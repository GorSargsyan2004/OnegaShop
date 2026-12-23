import { IsBoolean, IsOptional } from 'class-validator';

export class TriggerArmsoftSyncDto {
  @IsOptional()
  @IsBoolean()
  dryRun?: boolean;

  @IsOptional()
  @IsBoolean()
  syncPrices?: boolean;
}
