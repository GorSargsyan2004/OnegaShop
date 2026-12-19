import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Res,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { DownstreamAuthGuard } from '@onegashop/shared';
import { AuthService } from './auth.service';
import {
  LoginDto,
  RegisterRequestDto,
  VerifyOtpDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  OAuthExchangeDto,
} from './dto/auth.dto';

const AUTH_COOKIE_NAME = 'onega_token';
const AUTH_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 1 day

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setAuthCookie(res: Response, token: string) {
    res.cookie(AUTH_COOKIE_NAME, token, {
      ...getCookieOptions(),
      maxAge: AUTH_COOKIE_MAX_AGE_MS,
    });
  }

  @Get('providers')
  getProviders() {
    return this.authService.getEnabledProviders();
  }

  @Get('me')
  @UseGuards(DownstreamAuthGuard)
  async getMe(@Req() req: any) {
    return this.authService.getCurrentUser(req.user.id);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
    return { message: 'Logged out' };
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Get('google')
  async googleLogin(@Query('returnTo') returnTo: string | undefined, @Res() res: Response) {
    const frontendUrl = this.authService.getFrontendBaseUrl();
    try {
      const authUrl = await this.authService.buildGoogleAuthUrl(returnTo);
      return res.redirect(authUrl);
    } catch {
      return res.redirect(`${frontendUrl}/auth/callback?error=oauth_not_configured`);
    }
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Res() res: Response,
  ) {
    const frontendUrl = this.authService.getFrontendBaseUrl();
    if (oauthError || !code || !state) {
      return res.redirect(`${frontendUrl}/auth/callback?error=oauth_cancelled`);
    }

    try {
      const { ticket, returnTo } = await this.authService.handleGoogleCallback(code, state);
      const params = new URLSearchParams({ ticket, returnTo });
      return res.redirect(`${frontendUrl}/auth/callback?${params.toString()}`);
    } catch {
      return res.redirect(`${frontendUrl}/auth/callback?error=oauth_failed`);
    }
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('oauth/exchange')
  @HttpCode(HttpStatus.OK)
  async exchangeOAuthTicket(
    @Body() dto: OAuthExchangeDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.exchangeOAuthTicket(dto.ticket);
    this.setAuthCookie(res, result.accessToken);
    return result;
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto);
    this.setAuthCookie(res, result.accessToken);
    return result;
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @Post('register-request')
  @HttpCode(HttpStatus.OK)
  async registerRequest(@Body() dto: RegisterRequestDto) {
    return this.authService.registerRequest(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(@Body() dto: VerifyOtpDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.verifyOtp(dto);
    this.setAuthCookie(res, result.accessToken);
    return result;
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }
}
