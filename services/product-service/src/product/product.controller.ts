import { Controller, Get, Param, Query, Post } from '@nestjs/common';
import { ProductService } from './product.service';
import { EventPattern, Payload } from '@nestjs/microservices';

@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @EventPattern('OrderCreated')
  handleOrderCreated(@Payload() data: any) {
    console.log(`[Product Service] Received OrderCreated event for orderId: ${data.orderId}, productId: ${data.productId}`);
    // Here we would process stock updates and emit StockUpdated event back
  }

  @Get()
  async getProducts(@Query('categoryId') categoryId?: string) {
    if (categoryId) {
      return this.productService.getProductsByCategory(categoryId);
    }
    return this.productService.getAllProducts();
  }

  @Get(':id')
  async getProductById(@Param('id') id: string) {
    return this.productService.getProductById(parseInt(id, 10));
  }

  @Post(':id/request')
  async requestRestock(@Param('id') id: string) {
    return this.productService.requestRestock(parseInt(id, 10));
  }
}
