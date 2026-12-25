import {
  Controller,
  Get,
  Post,
  Param,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import * as fs from 'fs';
import { DownstreamAuthGuard, RolesGuard, Roles } from '@onegashop/shared';
import { BackupService } from './backup.service';

@Controller('admin/backups')
@UseGuards(DownstreamAuthGuard, RolesGuard)
@Roles('ADMIN')
export class BackupController {
  constructor(private readonly backupService: BackupService) {}

  @Get()
  async listBackups() {
    return this.backupService.listBackups();
  }

  @Post()
  async createBackup() {
    return this.backupService.createManualBackup();
  }

  @Post(':filename/restore')
  async restoreBackup(@Param('filename') filename: string) {
    return this.backupService.restoreBackup(filename);
  }

  @Get(':filename/download')
  async downloadBackup(@Param('filename') filename: string, @Res() res: Response) {
    const { filename: safeName, filePath } = await this.backupService.getDownloadInfo(filename);
    res.setHeader('Content-Type', 'application/gzip');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    fs.createReadStream(filePath).pipe(res);
  }
}
