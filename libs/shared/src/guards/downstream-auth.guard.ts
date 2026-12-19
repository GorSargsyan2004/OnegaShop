import {
  CanActivate,
  ExecutionContext,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Request } from 'express';
import * as crypto from 'crypto';

function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

@Injectable()
export class DownstreamAuthGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const expectedSecret = process.env.INTERNAL_API_SECRET;
    if (!expectedSecret) {
      throw new InternalServerErrorException('INTERNAL_API_SECRET is not configured');
    }

    const request = context.switchToHttp().getRequest<Request>();

    const providedSecret = request.headers['x-internal-secret'];
    if (
      typeof providedSecret !== 'string' ||
      !timingSafeEqualString(providedSecret, expectedSecret)
    ) {
      throw new UnauthorizedException('Invalid or missing internal gateway credentials');
    }

    const userId = request.headers['x-user-id'];
    const userRole = request.headers['x-user-role'];

    if (typeof userId !== 'string' || !userId.trim()) {
      throw new UnauthorizedException('Missing x-user-id header. Request must pass through API Gateway.');
    }

    const normalizedRole = typeof userRole === 'string' ? userRole : undefined;

    (request as any).user = { id: userId, role: normalizedRole };

    return true;
  }
}
