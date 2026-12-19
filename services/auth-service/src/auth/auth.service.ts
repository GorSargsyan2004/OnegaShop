import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import * as bcrypt from 'bcrypt';
import {
  LoginDto,
  RegisterRequestDto,
  VerifyOtpDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import { JwtService } from '@nestjs/jwt';
import { RedisService } from '../redis/redis.service';
import { MailService } from '../mail/mail.service';
import * as crypto from 'crypto';

const OTP_TTL_SECONDS = 300;
const MAX_OTP_ATTEMPTS = 5;
const BCRYPT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private redisService: RedisService,
    private mailService: MailService,
  ) {}

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private generateOtp(): string {
    return crypto.randomInt(100000, 1000000).toString();
  }

  private isOtpEqual(expected: string, provided: string): boolean {
    const a = Buffer.from(expected);
    const b = Buffer.from(provided);
    if (a.length !== b.length) {
      return false;
    }
    return crypto.timingSafeEqual(a, b);
  }

  async login(dto: LoginDto) {
    const email = this.normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { email },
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
      accessToken,
    };
  }

  async registerRequest(dto: RegisterRequestDto) {
    const email = this.normalizeEmail(dto.email);
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email already in use');
    }

    const code = this.generateOtp();
    const hashedPassword = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const state = JSON.stringify({ code, password: hashedPassword });
    await this.redisService.set(`otp_register:${email}`, state, OTP_TTL_SECONDS);
    await this.redisService.del(`otp_register_attempts:${email}`);

    await this.mailService.sendOtpEmail(email, 'Registration', code);

    return { message: 'OTP sent to email' };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const email = this.normalizeEmail(dto.email);
    const stateKey = `otp_register:${email}`;
    const attemptsKey = `otp_register_attempts:${email}`;

    const stateStr = await this.redisService.get(stateKey);
    if (!stateStr) {
      throw new BadRequestException('OTP expired or invalid');
    }

    const state = JSON.parse(stateStr);
    if (!this.isOtpEqual(String(state.code), dto.code.trim())) {
      const attempts = await this.redisService.incrementWithTtl(attemptsKey, OTP_TTL_SECONDS);
      if (attempts >= MAX_OTP_ATTEMPTS) {
        await this.redisService.del(stateKey);
        await this.redisService.del(attemptsKey);
        throw new UnauthorizedException('Too many invalid OTP attempts. Please request a new code.');
      }
      throw new UnauthorizedException('Invalid OTP code');
    }

    let user;
    try {
      user = await this.prisma.user.create({
        data: {
          email,
          password: state.password,
          isVerified: true,
        },
      });
    } catch (err: any) {
      if (err?.code === 'P2002') {
        throw new ConflictException('Email already in use');
      }
      throw err;
    }

    await this.redisService.del(stateKey);
    await this.redisService.del(attemptsKey);

    const payload = { sub: user.id, role: user.role, email: user.email };
    const accessToken = this.jwtService.sign(payload);

    return {
      message: 'Registration successful',
      userId: user.id,
      accessToken,
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = this.normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Return success anyway to prevent email enumeration
      return { message: 'If that email exists, an OTP has been sent' };
    }

    const code = this.generateOtp();
    await this.redisService.set(`otp_reset:${email}`, code, OTP_TTL_SECONDS);
    await this.redisService.del(`otp_reset_attempts:${email}`);
    await this.mailService.sendOtpEmail(email, 'Password Reset', code);

    return { message: 'If that email exists, an OTP has been sent' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const email = this.normalizeEmail(dto.email);
    const codeKey = `otp_reset:${email}`;
    const attemptsKey = `otp_reset_attempts:${email}`;

    const code = await this.redisService.get(codeKey);
    if (!code) {
      throw new BadRequestException('OTP expired or invalid');
    }

    if (!this.isOtpEqual(code, dto.code.trim())) {
      const attempts = await this.redisService.incrementWithTtl(attemptsKey, OTP_TTL_SECONDS);
      if (attempts >= MAX_OTP_ATTEMPTS) {
        await this.redisService.del(codeKey);
        await this.redisService.del(attemptsKey);
        throw new UnauthorizedException('Too many invalid OTP attempts. Please request a new code.');
      }
      throw new UnauthorizedException('Invalid OTP code');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    await this.prisma.user.update({
      where: { email },
      data: { password: hashedPassword },
    });

    await this.redisService.del(codeKey);
    await this.redisService.del(attemptsKey);

    return { message: 'Password reset successfully' };
  }
}
