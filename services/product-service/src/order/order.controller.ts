import { Controller, Post, Get, Body, Req, UseGuards } from '@nestjs/common';
import { DownstreamAuthGuard } from '@onegashop/shared';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/order.dto';

@Controller('orders')
@UseGuards(DownstreamAuthGuard)
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  async createOrder(@Req() req: any, @Body() body: CreateOrderDto) {
    return this.orderService.createOrder(req.user.id, body);
  }

  @Get('me')
  async getMyOrders(@Req() req: any) {
    return this.orderService.getUserOrders(req.user.id);
  }
}
