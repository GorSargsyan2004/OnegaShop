import { Injectable, NestMiddleware, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private readonly jwtService: JwtService) {}

  use(req: Request, res: Response, next: NextFunction) {
    if (req.method === 'OPTIONS') {
      return next();
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid authorization header');
    }

    const token = authHeader.split(' ')[1];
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

      // Strip the authorization header so downstream services only trust verified gateway headers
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
