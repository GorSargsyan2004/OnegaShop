import { PrismaService } from '../prisma.service';
import { RegisterDto, LoginDto, RegisterRequestDto, VerifyOtpDto, ForgotPasswordDto, ResetPasswordDto } from './dto/auth.dto';
import { JwtService } from '@nestjs/jwt';
import { RedisService } from '../redis/redis.service';
import { MailService } from '../mail/mail.service';
export declare class AuthService {
    private prisma;
    private jwtService;
    private redisService;
    private mailService;
    constructor(prisma: PrismaService, jwtService: JwtService, redisService: RedisService, mailService: MailService);
    private generateOtp;
    register(dto: RegisterDto): Promise<void>;
    login(dto: LoginDto): Promise<{
        message: string;
        userId: string;
        accessToken: string;
    }>;
    registerRequest(dto: RegisterRequestDto): Promise<{
        message: string;
    }>;
    verifyOtp(dto: VerifyOtpDto): Promise<{
        message: string;
        userId: string;
        accessToken: string;
    }>;
    forgotPassword(dto: ForgotPasswordDto): Promise<{
        message: string;
    }>;
    resetPassword(dto: ResetPasswordDto): Promise<{
        message: string;
    }>;
}
