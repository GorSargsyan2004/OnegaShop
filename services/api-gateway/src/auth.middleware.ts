import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtService } from '@nestjs/jwt';

function extractCookieToken(cookieHeader?: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === 'onega_token') {
      const value = pair.slice(idx + 1).trim();
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private readonly jwtService: JwtService) {}

  use(req: Request, res: Response, next: NextFunction) {
    if (req.method === 'OPTIONS') {
      return next();
    }

    let token: string | null = null;

    // 1. Check Authorization: Bearer <token> (for API/CLI clients)
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const candidate = authHeader.slice(7).trim();
      if (candidate && candidate !== 'null' && candidate !== 'undefined') {
        token = candidate;
      }
    }

    // 2. Fall back to HttpOnly session cookie (browser sessions)
    if (!token) {
      token = extractCookieToken(req.headers.cookie);
    }

    if (!token) {
      throw new UnauthorizedException('Missing or invalid authentication credentials');
    }

    try {
      const payload = this.jwtService.verify(token);
      const userId = payload.sub || payload.id;
      if (!userId) {
        throw new UnauthorizedException('Invalid token payload');
      }

      // Inject verified X-User-Id and X-User-Role for downstream services
      req.headers['x-user-id'] = String(userId);
      req.headers['x-user-role'] = String(payload.role || 'USER');

      // Normalize URL to prevent case/slash bypasses on /api/admin
      const rawUrl = (req.originalUrl || req.path || '').split('?')[0];
      const normalizedUrl = rawUrl.replace(/\/+/g, '/').toLowerCase();
      const isAdminRoute = normalizedUrl === '/api/admin' || normalizedUrl.startsWith('/api/admin/');

      if (isAdminRoute && payload.role !== 'ADMIN') {
        throw new ForbiddenException('Admin access required');
      }

      // Strip credentials so downstream services only trust verified gateway headers
      delete req.headers.authorization;
      next();
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
