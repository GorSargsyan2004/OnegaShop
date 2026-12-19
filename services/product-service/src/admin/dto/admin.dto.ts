import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

export function isSafeMediaReference(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 512) return false;

  // 1. Local gateway upload path (/uploads/<hex>.<ext>)
  if (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(trimmed) && !trimmed.includes('..')) {
    return true;
  }

  // 2. HTTPS (or local dev HTTP) image URL
  if (/^https?:\/\/[^\s"'<>]+$/i.test(trimmed)) {
    return true;
  }

  // 3. Short emoji / icon label (no HTML, colons, slashes, or control chars)
  if (trimmed.length <= 16 && !/[<>:"/\\|?*\x00-\x1f]/.test(trimmed)) {
    return true;
  }

  return false;
}

@ValidatorConstraint({ name: 'isSafeMedia', async: false })
export class IsSafeMediaConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (value === null || value === undefined || value === '') return true;
    return isSafeMediaReference(value);
  }

  defaultMessage(): string {
    return 'Media field must be a /uploads/... path, an http(s) URL, or a short emoji icon (max 512 chars).';
  }
}

export class CreateProductDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  id?: number;

  @IsObject()
  name: Record<string, string>;

  @IsOptional()
  @IsObject()
  description?: Record<string, string> | null;

  @IsNumber()
  @Min(0)
  price: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discountPrice?: number | null;

  @IsInt()
  @Min(0)
  quantity: number;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  category: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  subcategory1: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  subcategory2?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  brand?: string | null;

  @IsOptional()
  @IsBoolean()
  isNew?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  @Validate(IsSafeMediaConstraint)
  image?: string | null;
}

export class UpdateProductDto {
  @IsOptional()
  @IsObject()
  name?: Record<string, string>;

  @IsOptional()
  @IsObject()
  description?: Record<string, string> | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discountPrice?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  quantity?: number;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  subcategory1?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  subcategory2?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  brand?: string | null;

  @IsOptional()
  @IsBoolean()
  isNew?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  @Validate(IsSafeMediaConstraint)
  image?: string | null;
}

export class CreateCollectionDto {
  @IsObject()
  title: Record<string, string>;

  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'Handle must contain only lowercase letters, digits, and hyphens',
  })
  @MaxLength(100)
  handle: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsInt({ each: true })
  productIds?: number[];
}

export class UpdateCollectionDto {
  @IsOptional()
  @IsObject()
  title?: Record<string, string>;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'Handle must contain only lowercase letters, digits, and hyphens',
  })
  @MaxLength(100)
  handle?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsInt({ each: true })
  productIds?: number[];
}

export class CreateBlogDto {
  @IsObject()
  title: Record<string, string>;

  @IsOptional()
  @IsObject()
  subtitle?: Record<string, string> | null;

  @IsObject()
  content: Record<string, string>;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  date?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(512, { each: true })
  @Validate(IsSafeMediaConstraint, { each: true })
  images?: string[];
}

export class UpdateBlogDto {
  @IsOptional()
  @IsObject()
  title?: Record<string, string>;

  @IsOptional()
  @IsObject()
  subtitle?: Record<string, string> | null;

  @IsOptional()
  @IsObject()
  content?: Record<string, string>;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  date?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(512, { each: true })
  @Validate(IsSafeMediaConstraint, { each: true })
  images?: string[];
}
