import { Controller, Post, Get, Body, Req, UnauthorizedException } from '@nestjs/common';
import { OrderService } from './order.service';

@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  async createOrder(@Req() req: any, @Body() body: any) {
    const userId = req.headers['x-user-id'];
    if (!userId) {
      throw new UnauthorizedException('User ID is required');
    }

    return this.orderService.createOrder(userId, body);
  }

  @Get('me')
  async getMyOrders(@Req() req: any) {
    const userId = req.headers['x-user-id'];
    if (!userId) {
      throw new UnauthorizedException('User ID is required');
    }

    return this.orderService.getUserOrders(userId);
  }
}
