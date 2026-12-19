import { Controller, Get, Param, Query, Post, ParseIntPipe, UseGuards, Req } from '@nestjs/common';
import { DownstreamAuthGuard } from '@onegashop/shared';
import { ProductService } from './product.service';

@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  async getProducts(@Query('categoryId') categoryId?: string) {
    if (categoryId) {
      return this.productService.getProductsByCategory(categoryId);
    }
    return this.productService.getAllProducts();
  }

  @Get('blogs')
  async getBlogs() {
    return this.productService.getBlogs();
  }

  @Get('collections')
  async getCollections() {
    return this.productService.getCollections();
  }

  @Get(':id')
  async getProductById(@Param('id', ParseIntPipe) id: number) {
    return this.productService.getProductById(id);
  }

  @Post(':id/like')
  @UseGuards(DownstreamAuthGuard)
  async toggleLike(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.productService.toggleLike(id, req.user.id);
  }

  @Post(':id/request')
  @UseGuards(DownstreamAuthGuard)
  async requestRestock(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.productService.requestRestock(id, req.user.id);
  }
}
