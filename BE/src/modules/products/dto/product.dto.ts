import { ProductStatus, UserStatus, VariantStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimStringArray = ({ value }: { value: unknown }) =>
  Array.isArray(value)
    ? value.map((item) => (typeof item === 'string' ? item.trim() : item))
    : value;

const HTTP_URL_OPTIONS = {
  require_protocol: true,
  protocols: ['http', 'https'] as string[],
};

const CATEGORY_STATUSES = [UserStatus.ACTIVE, UserStatus.INACTIVE] as const;

export class CreateProductCategoryDto {
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  slug!: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @Transform(trimString)
  @IsUrl(HTTP_URL_OPTIONS)
  image?: string;

  @IsOptional()
  @IsIn(CATEGORY_STATUSES)
  status?: 'ACTIVE' | 'INACTIVE';
}

export class UpdateProductCategoryDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  slug?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @Transform(trimString)
  @IsUrl(HTTP_URL_OPTIONS)
  image?: string;

  @IsOptional()
  @IsIn(CATEGORY_STATUSES)
  status?: 'ACTIVE' | 'INACTIVE';
}

export class ProductVariantInputDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  id?: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  sku!: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(50)
  size?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(50)
  color?: string;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsInt()
  @Min(0)
  stock!: number;

  @IsOptional()
  @IsEnum(VariantStatus)
  status?: VariantStatus;
}

export class CreateProductVariantDto {
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  sku!: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(50)
  size?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(50)
  color?: string;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsInt()
  @Min(0)
  stock!: number;

  @IsOptional()
  @IsEnum(VariantStatus)
  status?: VariantStatus;
}

export class UpdateProductVariantDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  sku?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(50)
  size?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(50)
  color?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number;

  @IsOptional()
  @IsEnum(VariantStatus)
  status?: VariantStatus;
}

export class CreateProductImageDto {
  @Transform(trimString)
  @IsUrl(HTTP_URL_OPTIONS)
  imageUrl!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateProductDto {
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  categoryId!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(220)
  slug!: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  description?: string;

  @IsNumber()
  @Min(0)
  basePrice!: number;

  @IsOptional()
  @Transform(trimString)
  @IsUrl(HTTP_URL_OPTIONS)
  thumbnail?: string;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @Transform(trimStringArray)
  @IsArray()
  @IsUrl(HTTP_URL_OPTIONS, { each: true })
  images?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductVariantInputDto)
  variants?: ProductVariantInputDto[];
}

export class UpdateProductDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  categoryId?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(220)
  slug?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  basePrice?: number;

  @IsOptional()
  @Transform(trimString)
  @IsUrl(HTTP_URL_OPTIONS)
  thumbnail?: string;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @Transform(trimStringArray)
  @IsArray()
  @IsUrl(HTTP_URL_OPTIONS, { each: true })
  images?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductVariantInputDto)
  variants?: ProductVariantInputDto[];
}