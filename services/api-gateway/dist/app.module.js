"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const http_proxy_middleware_1 = require("http-proxy-middleware");
const jwt_1 = require("@nestjs/jwt");
const auth_middleware_1 = require("./auth.middleware");
let AppModule = class AppModule {
    configure(consumer) {
        consumer
            .apply(auth_middleware_1.AuthMiddleware)
            .exclude({ path: '/api/auth/login', method: common_1.RequestMethod.POST }, { path: '/api/auth/register', method: common_1.RequestMethod.POST }, { path: '/api/auth/register-request', method: common_1.RequestMethod.POST }, { path: '/api/auth/verify-otp', method: common_1.RequestMethod.POST }, { path: '/api/auth/forgot-password', method: common_1.RequestMethod.POST }, { path: '/api/auth/reset-password', method: common_1.RequestMethod.POST }, { path: '/api/products', method: common_1.RequestMethod.GET }, { path: '/api/products/(.*)', method: common_1.RequestMethod.GET }, { path: '/', method: common_1.RequestMethod.GET })
            .forRoutes('*');
        consumer
            .apply((0, http_proxy_middleware_1.createProxyMiddleware)({
            target: 'http://auth-service:3001',
            changeOrigin: true,
            pathRewrite: (path) => {
                return `/auth${path}`;
            },
        }))
            .forRoutes('/api/auth');
        consumer
            .apply((0, http_proxy_middleware_1.createProxyMiddleware)({
            target: 'http://product-service:3002',
            changeOrigin: true,
            pathRewrite: (path) => {
                return `/products${path}`;
            },
        }))
            .forRoutes('/api/products');
        consumer
            .apply((0, http_proxy_middleware_1.createProxyMiddleware)({
            target: 'http://product-service:3002',
            changeOrigin: true,
            pathRewrite: (path) => {
                return `/orders${path}`;
            },
        }))
            .forRoutes('/api/orders');
        consumer
            .apply((0, http_proxy_middleware_1.createProxyMiddleware)({
            target: 'http://product-service:3002',
            changeOrigin: true,
            pathRewrite: (path) => {
                return `/admin${path}`;
            },
        }))
            .forRoutes('/api/admin');
    }
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            jwt_1.JwtModule.register({
                secret: process.env.JWT_SECRET || 'supersecret',
                signOptions: { expiresIn: '1d' },
            }),
        ],
        controllers: [],
        providers: [],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map