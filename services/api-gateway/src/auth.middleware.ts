import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private readonly jwtService: JwtService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid authorization header');
    }

    const token = authHeader.split(' ')[1];
    try {
      const payload = this.jwtService.verify(token);
      // Inject X-User-Id and X-User-Role for downstream services
      req.headers['x-user-id'] = payload.sub || payload.id;
      req.headers['x-user-role'] = payload.role;

      // Restrict /api/admin/* routes to ADMIN role
      const isUrlAdmin = req.originalUrl && req.originalUrl.startsWith('/api/admin');
      const isPathAdmin = req.path && req.path.startsWith('/api/admin');
      
      if ((isUrlAdmin || isPathAdmin) && payload.role !== 'ADMIN') {
        throw new UnauthorizedException('Admin access required');
      }

      // You can strip the authorization header if you don't want downstream to see it,
      // but usually it's fine. We'll strip it to enforce downstream checking the x-user-id.
      delete req.headers.authorization;
      next();
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
