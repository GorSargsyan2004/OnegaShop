import { Module, MiddlewareConsumer, NestModule, RequestMethod } from '@nestjs/common';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { JwtModule } from '@nestjs/jwt';
import { Request, Response, NextFunction } from 'express';
import { AuthMiddleware } from './auth.middleware';

function getRequiredSecret(envVar: string): string {
  const value = process.env[envVar];
  if (!value || value === 'supersecret' || value.length < 16) {
    throw new Error(
      `${envVar} must be set to a strong secret (at least 16 characters, not a default placeholder).`,
    );
  }
  return value;
}

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: getRequiredSecret('JWT_SECRET'),
        signOptions: { expiresIn: '1d' },
      }),
    }),
  ],
  controllers: [],
  providers: [],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    const internalSecret = getRequiredSecret('INTERNAL_API_SECRET');

    // Always strip client-supplied identity/internal headers and attach gateway secret
    consumer
      .apply((req: Request, _res: Response, next: NextFunction) => {
        delete req.headers['x-user-id'];
        delete req.headers['x-user-role'];
        delete req.headers['x-internal-secret'];
        req.headers['x-internal-secret'] = internalSecret;
        next();
      })
      .forRoutes('*');

    // Apply auth middleware to all routes except public ones
    consumer
      .apply(AuthMiddleware)
      .exclude(
        { path: '/api/auth/providers', method: RequestMethod.GET },
        { path: '/api/auth/google', method: RequestMethod.GET },
        { path: '/api/auth/google/callback', method: RequestMethod.GET },
        { path: '/api/auth/oauth/exchange', method: RequestMethod.POST },
        { path: '/api/auth/logout', method: RequestMethod.POST },
        { path: '/api/auth/login', method: RequestMethod.POST },
        { path: '/api/auth/register-request', method: RequestMethod.POST },
        { path: '/api/auth/verify-otp', method: RequestMethod.POST },
        { path: '/api/auth/forgot-password', method: RequestMethod.POST },
        { path: '/api/auth/reset-password', method: RequestMethod.POST },
        { path: '/api/products', method: RequestMethod.GET },
        { path: '/api/products/*path', method: RequestMethod.GET },
        { path: '/uploads/*path', method: RequestMethod.GET },
        { path: '/', method: RequestMethod.GET },
      )
      .forRoutes('*');

    // Proxy to auth-service
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.AUTH_SERVICE_URL || 'http://auth-service:3001',
          changeOrigin: true,
          xfwd: true,
          pathRewrite: (path) => `/auth${path}`,
        }),
      )
      .forRoutes('/api/auth');

    // Proxy to product-service
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.PRODUCT_SERVICE_URL || 'http://product-service:3002',
          changeOrigin: true,
          xfwd: true,
          pathRewrite: (path) => `/products${path}`,
        }),
      )
      .forRoutes('/api/products');

    // Proxy orders to product-service
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.PRODUCT_SERVICE_URL || 'http://product-service:3002',
          changeOrigin: true,
          xfwd: true,
          pathRewrite: (path) => `/orders${path}`,
        }),
      )
      .forRoutes('/api/orders');

    // Proxy admin routes to product-service
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.PRODUCT_SERVICE_URL || 'http://product-service:3002',
          changeOrigin: true,
          xfwd: true,
          pathRewrite: (path) => `/admin${path}`,
        }),
      )
      .forRoutes('/api/admin');

    // Proxy uploads to product-service
    consumer
      .apply(
        createProxyMiddleware({
          target: process.env.PRODUCT_SERVICE_URL || 'http://product-service:3002',
          changeOrigin: true,
          xfwd: true,
        }),
      )
      .forRoutes('/uploads');
  }
}
