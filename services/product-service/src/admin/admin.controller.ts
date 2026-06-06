import { Controller, Get, Post, Patch, Param, Body, UseGuards, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AdminService } from './admin.service';
import { RolesGuard, Roles, DownstreamAuthGuard } from '@onegashop/shared';

@Controller('admin')
@UseGuards(DownstreamAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('products')
  async createProduct(@Body() data: any) {
    return this.adminService.createProduct(data);
  }

  @Patch('products/:id')
  async updateProduct(@Param('id') id: string, @Body() data: any) {
    return this.adminService.updateProduct(parseInt(id, 10), data);
  }

  @Get('orders')
  async getOrders() {
    return this.adminService.getOrders();
  }

  @Patch('orders/:id/apply')
  async applyOrder(@Param('id') id: string) {
    return this.adminService.applyOrder(id);
  }

  @Post('import-products')
  @UseInterceptors(FileInterceptor('file'))
  async importProducts(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    return this.adminService.importProducts(file.buffer);
  }
}
