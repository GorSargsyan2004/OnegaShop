import { Module } from '@nestjs/common';
import { ProductModule } from './product/product.module';
import { AdminModule } from './admin/admin.module';
import { OrderModule } from './order/order.module';
import { PrismaService } from './prisma.service';

@Module({
  imports: [ProductModule, AdminModule, OrderModule],
  controllers: [],
  providers: [PrismaService],
})
export class AppModule {}
