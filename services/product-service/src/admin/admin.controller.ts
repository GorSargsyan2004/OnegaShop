import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  ParseIntPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AdminService } from './admin.service';
import { RolesGuard, Roles, DownstreamAuthGuard } from '@onegashop/shared';
import {
  CreateProductDto,
  UpdateProductDto,
  CreateCollectionDto,
  UpdateCollectionDto,
  CreateBlogDto,
  UpdateBlogDto,
} from './dto/admin.dto';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

@Controller('admin')
@UseGuards(DownstreamAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('products')
  async getProducts() {
    return this.adminService.getProducts();
  }

  @Post('products')
  async createProduct(@Body() data: CreateProductDto) {
    return this.adminService.createProduct(data);
  }

  @Patch('products/:id')
  async updateProduct(@Param('id', ParseIntPipe) id: number, @Body() data: UpdateProductDto) {
    return this.adminService.updateProduct(id, data);
  }

  @Delete('products/:id')
  async deleteProduct(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteProduct(id);
  }

  @Get('orders')
  async getOrders() {
    return this.adminService.getOrders();
  }

  @Patch('orders/:id/apply')
  async applyOrder(@Param('id') id: string) {
    return this.adminService.applyOrder(id);
  }

  @Patch('orders/:id/cancel')
  async cancelOrder(@Param('id') id: string) {
    return this.adminService.cancelOrder(id);
  }

  @Post('import-products')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_UPLOAD_BYTES },
    }),
  )
  async importProducts(
    @UploadedFile() file: Express.Multer.File,
    @Query('mode') mode?: string,
    @Query('mirrorImages') mirrorImages?: string,
    @Query('zeroMissing') zeroMissing?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    return this.adminService.importProducts(file, {
      mode: mode === 'create_only' ? 'create_only' : 'upsert',
      mirrorImages: mirrorImages === 'true',
      zeroMissing: zeroMissing === 'true',
    });
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_UPLOAD_BYTES },
    }),
  )
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    return this.adminService.uploadFile(file);
  }

  // Collections
  @Get('collections')
  async getCollections() {
    return this.adminService.getCollections();
  }

  @Post('collections')
  async createCollection(@Body() data: CreateCollectionDto) {
    return this.adminService.createCollection(data);
  }

  @Patch('collections/:id')
  async updateCollection(@Param('id') id: string, @Body() data: UpdateCollectionDto) {
    return this.adminService.updateCollection(id, data);
  }

  @Delete('collections/:id')
  async deleteCollection(@Param('id') id: string) {
    return this.adminService.deleteCollection(id);
  }

  // Blogs
  @Get('blogs')
  async getBlogs() {
    return this.adminService.getBlogs();
  }

  @Post('blogs')
  async createBlog(@Body() data: CreateBlogDto) {
    return this.adminService.createBlog(data);
  }

  @Patch('blogs/:id')
  async updateBlog(@Param('id') id: string, @Body() data: UpdateBlogDto) {
    return this.adminService.updateBlog(id, data);
  }

  @Delete('blogs/:id')
  async deleteBlog(@Param('id') id: string) {
    return this.adminService.deleteBlog(id);
  }
}
