"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DownstreamAuthGuard = void 0;
const common_1 = require("@nestjs/common");
let DownstreamAuthGuard = class DownstreamAuthGuard {
    canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const userId = request.headers['x-user-id'];
        const userRole = request.headers['x-user-role'];
        if (!userId) {
            throw new common_1.UnauthorizedException('Missing x-user-id header. Request must pass through API Gateway.');
        }
        request.user = { id: userId, role: userRole };
        return true;
    }
};
exports.DownstreamAuthGuard = DownstreamAuthGuard;
exports.DownstreamAuthGuard = DownstreamAuthGuard = __decorate([
    (0, common_1.Injectable)()
], DownstreamAuthGuard);
//# sourceMappingURL=downstream-auth.guard.js.map