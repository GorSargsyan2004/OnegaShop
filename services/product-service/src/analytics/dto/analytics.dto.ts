import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export const ANALYTICS_EVENT_TYPES = [
  'page_view',
  'product_view',
  'add_to_cart',
  'checkout_start',
  'social_click',
  'search',
  'ui_click',
] as const;

export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];

export class TrackEventDto {
  @IsIn(ANALYTICS_EVENT_TYPES)
  type: AnalyticsEventType;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  path?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  productId?: number;

  @IsOptional()
  @IsIn(['en', 'ru', 'arm'])
  lang?: 'en' | 'ru' | 'arm';

  @IsOptional()
  @IsString()
  @MaxLength(300)
  referrer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  target?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  query?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  resultCount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  visitorId?: string;
}
