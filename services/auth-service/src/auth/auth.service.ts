import { Injectable, ConflictException, UnauthorizedException, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto, LoginDto, RegisterRequestDto, VerifyOtpDto, ForgotPasswordDto, ResetPasswordDto } from './dto/auth.dto';
import { JwtService } from '@nestjs/jwt';
import { RedisService } from '../redis/redis.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private redisService: RedisService,
    private mailService: MailService,
  ) {}

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // Fallback for old register flow if still needed, otherwise just throws
  async register(dto: RegisterDto) {
    throw new BadRequestException('Please use OTP registration flow');
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, role: user.role, email: user.email };
    const accessToken = this.jwtService.sign(payload);

    return { 
      message: 'Login successful', 
      userId: user.id,
      accessToken
    };
  }

  async registerRequest(dto: RegisterRequestDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already in use');
    }

    const code = this.generateOtp();
    const hashedPassword = await bcrypt.hash(dto.password, 10);
    
    // Store hashedPassword in Redis temporarily alongside OTP so we can create user later
    const state = JSON.stringify({ code, password: hashedPassword });
    await this.redisService.set(`otp_register:${dto.email}`, state, 300);

    await this.mailService.sendOtpEmail(dto.email, 'Registration');

    return { message: 'OTP sent to email' };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const stateStr = await this.redisService.get(`otp_register:${dto.email}`);
    if (!stateStr) {
      throw new BadRequestException('OTP expired or invalid');
    }

    const state = JSON.parse(stateStr);
    if (state.code !== dto.code) {
      throw new UnauthorizedException('Invalid OTP code');
    }

    // OTP is valid, create user
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: state.password,
      },
    });

    await this.redisService.del(`otp_register:${dto.email}`);

    const payload = { sub: user.id, role: user.role, email: user.email };
    const accessToken = this.jwtService.sign(payload);

    return { 
      message: 'Registration successful', 
      userId: user.id,
      accessToken
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      // Return success anyway to prevent email enumeration
      return { message: 'If that email exists, an OTP has been sent' };
    }

    const code = this.generateOtp();
    await this.redisService.set(`otp_reset:${dto.email}`, code, 300);
    await this.mailService.sendOtpEmail(dto.email, 'Password Reset');

    return { message: 'If that email exists, an OTP has been sent' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const code = await this.redisService.get(`otp_reset:${dto.email}`);
    if (!code) {
      throw new BadRequestException('OTP expired or invalid');
    }

    if (code !== dto.code) {
      throw new UnauthorizedException('Invalid OTP code');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { email: dto.email },
      data: { password: hashedPassword },
    });

    await this.redisService.del(`otp_reset:${dto.email}`);

    return { message: 'Password reset successfully' };
  }
}
