import {
  IsArray,
  IsBoolean,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CategoryNameDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  en: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  ru?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  arm?: string;
}

export class CreateCategoryDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  parentId?: string | null;

  @IsObject()
  @ValidateNested()
  @Type(() => CategoryNameDto)
  name: CategoryNameDto;

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateCategoryDto {
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => CategoryNameDto)
  name?: CategoryNameDto;

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class ReorderCategoriesDto {
  @IsArray()
  @IsString({ each: true })
  orderedIds: string[];
}

export class CreateBrandGroupDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  id?: string;

  @IsObject()
  @ValidateNested()
  @Type(() => CategoryNameDto)
  name: CategoryNameDto;

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;
}

export class UpdateBrandGroupDto {
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => CategoryNameDto)
  name?: CategoryNameDto;

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class BrandMenuEntryInputDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  brandName: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  groupId?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsBoolean()
  isVisible: boolean;
}

export class SaveBrandsMenuDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrandMenuEntryInputDto)
  entries: BrandMenuEntryInputDto[];
}
