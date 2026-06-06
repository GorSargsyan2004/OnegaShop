import { Module, MiddlewareConsumer, NestModule, RequestMethod } from '@nestjs/common';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { JwtModule } from '@nestjs/jwt';
import { AuthMiddleware } from './auth.middleware';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'supersecret',
      signOptions: { expiresIn: '1d' },
    }),
  ],
  controllers: [],
  providers: [],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply auth middleware to all routes except public ones
    consumer
      .apply(AuthMiddleware)
      .exclude(
        { path: '/api/auth/login', method: RequestMethod.POST },
        { path: '/api/auth/register', method: RequestMethod.POST },
        { path: '/api/auth/register-request', method: RequestMethod.POST },
        { path: '/api/auth/verify-otp', method: RequestMethod.POST },
        { path: '/api/auth/forgot-password', method: RequestMethod.POST },
        { path: '/api/auth/reset-password', method: RequestMethod.POST },
        { path: '/api/products', method: RequestMethod.GET },
        { path: '/api/products/(.*)', method: RequestMethod.GET },
        { path: '/', method: RequestMethod.GET },
      )
      .forRoutes('*');

    // Proxy to auth-service
    consumer
      .apply(
        createProxyMiddleware({
          target: 'http://auth-service:3001',
          changeOrigin: true,
          pathRewrite: (path) => {
            return `/auth${path}`;
          },
        }),
      )
      .forRoutes('/api/auth');

    // Proxy to product-service
    consumer
      .apply(
        createProxyMiddleware({
          target: 'http://product-service:3002',
          changeOrigin: true,
          pathRewrite: (path) => {
            return `/products${path}`;
          },
        }),
      )
      .forRoutes('/api/products');

    // Proxy orders to product-service
    consumer
      .apply(
        createProxyMiddleware({
          target: 'http://product-service:3002',
          changeOrigin: true,
          pathRewrite: (path) => {
            return `/orders${path}`;
          },
        }),
      )
      .forRoutes('/api/orders');

    // Proxy admin routes to product-service for now
    consumer
      .apply(
        createProxyMiddleware({
          target: 'http://product-service:3002',
          changeOrigin: true,
          pathRewrite: (path) => {
            return `/admin${path}`;
          },
        }),
      )
      .forRoutes('/api/admin');
  }
}
