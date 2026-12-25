import { Module } from '@nestjs/common';
import { BackupController } from './backup.controller';
import { BackupService } from './backup.service';
import { PrismaService } from '../prisma.service';
import { ProductModule } from '../product/product.module';

@Module({
  imports: [ProductModule],
  controllers: [BackupController],
  providers: [BackupService, PrismaService],
  exports: [BackupService],
})
export class BackupModule {}
