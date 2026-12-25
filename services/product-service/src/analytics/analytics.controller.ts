import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import { DownstreamAuthGuard, RolesGuard, Roles } from '@onegashop/shared';
import { AnalyticsService } from './analytics.service';
import { TrackEventDto } from './dto/analytics.dto';

function extractClientIp(req: Request): string {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  return (req.ip || req.socket?.remoteAddress || 'unknown').replace(/^::ffff:/, '');
}

@Controller('products/analytics')
export class PublicAnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Post('track')
  @HttpCode(HttpStatus.ACCEPTED)
  async track(@Body() dto: TrackEventDto, @Req() req: Request) {
    const ip = extractClientIp(req);
    const userAgent =
      typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '';
    return this.analyticsService.trackEvent(dto, { ip, userAgent });
  }
}

@Controller('admin/analytics')
@UseGuards(DownstreamAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminAnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get()
  async getDashboard(@Query('range') range?: string) {
    return this.analyticsService.getAdminAnalytics(range);
  }
}
