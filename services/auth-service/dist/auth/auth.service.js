"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma.service");
const bcrypt = __importStar(require("bcrypt"));
const jwt_1 = require("@nestjs/jwt");
const redis_service_1 = require("../redis/redis.service");
const mail_service_1 = require("../mail/mail.service");
let AuthService = class AuthService {
    prisma;
    jwtService;
    redisService;
    mailService;
    constructor(prisma, jwtService, redisService, mailService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
        this.redisService = redisService;
        this.mailService = mailService;
    }
    generateOtp() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
    async register(dto) {
        throw new common_1.BadRequestException('Please use OTP registration flow');
    }
    async login(dto) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });
        if (!user) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        const isPasswordValid = await bcrypt.compare(dto.password, user.password);
        if (!isPasswordValid) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        const payload = { sub: user.id, role: user.role, email: user.email };
        const accessToken = this.jwtService.sign(payload);
        return {
            message: 'Login successful',
            userId: user.id,
            accessToken
        };
    }
    async registerRequest(dto) {
        const existingUser = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });
        if (existingUser) {
            throw new common_1.ConflictException('Email already in use');
        }
        const code = this.generateOtp();
        const hashedPassword = await bcrypt.hash(dto.password, 10);
        const state = JSON.stringify({ code, password: hashedPassword });
        await this.redisService.set(`otp_register:${dto.email}`, state, 300);
        await this.mailService.sendOtpEmail(dto.email, 'Registration');
        return { message: 'OTP sent to email' };
    }
    async verifyOtp(dto) {
        const stateStr = await this.redisService.get(`otp_register:${dto.email}`);
        if (!stateStr) {
            throw new common_1.BadRequestException('OTP expired or invalid');
        }
        const state = JSON.parse(stateStr);
        if (state.code !== dto.code) {
            throw new common_1.UnauthorizedException('Invalid OTP code');
        }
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
    async forgotPassword(dto) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });
        if (!user) {
            return { message: 'If that email exists, an OTP has been sent' };
        }
        const code = this.generateOtp();
        await this.redisService.set(`otp_reset:${dto.email}`, code, 300);
        await this.mailService.sendOtpEmail(dto.email, 'Password Reset');
        return { message: 'If that email exists, an OTP has been sent' };
    }
    async resetPassword(dto) {
        const code = await this.redisService.get(`otp_reset:${dto.email}`);
        if (!code) {
            throw new common_1.BadRequestException('OTP expired or invalid');
        }
        if (code !== dto.code) {
            throw new common_1.UnauthorizedException('Invalid OTP code');
        }
        const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
        await this.prisma.user.update({
            where: { email: dto.email },
            data: { password: hashedPassword },
        });
        await this.redisService.del(`otp_reset:${dto.email}`);
        return { message: 'Password reset successfully' };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService,
        redis_service_1.RedisService,
        mail_service_1.MailService])
], AuthService);
//# sourceMappingURL=auth.service.js.map