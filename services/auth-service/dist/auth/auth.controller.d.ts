import { AuthService } from './auth.service';
import { RegisterDto, LoginDto, RegisterRequestDto, VerifyOtpDto, ForgotPasswordDto, ResetPasswordDto } from './dto/auth.dto';
import { ClientProxy } from '@nestjs/microservices';
export declare class AuthController {
    private authService;
    private client;
    constructor(authService: AuthService, client: ClientProxy);
    createMockOrder(data: any): {
        status: string;
    };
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
