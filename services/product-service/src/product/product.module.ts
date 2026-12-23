import { Module } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductController } from './product.controller';
import { PrismaService } from '../prisma.service';
import { ProductRedisService } from './product-redis.service';

@Module({
  controllers: [ProductController],
  providers: [ProductService, PrismaService, ProductRedisService],
  exports: [ProductRedisService],
})
export class ProductModule {}
