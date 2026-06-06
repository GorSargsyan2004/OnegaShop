import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Observable } from 'rxjs';
import { Request } from 'express';

@Injectable()
export class DownstreamAuthGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    
    const userId = request.headers['x-user-id'];
    const userRole = request.headers['x-user-role'];
    
    if (!userId) {
      throw new UnauthorizedException('Missing x-user-id header. Request must pass through API Gateway.');
    }
    
    // Attach user id and role to request object for easy access in controllers
    (request as any).user = { id: userId, role: userRole };
    
    return true;
  }
}
