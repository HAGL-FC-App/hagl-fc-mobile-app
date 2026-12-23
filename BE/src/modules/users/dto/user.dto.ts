import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimLowerEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

// Nếu test bằng URL localhost không có TLD, thêm require_tld: false
const HTTP_URL_OPTIONS = {
  require_protocol: true,
  protocols: ['http', 'https'] as string[],
};

export class UpdateProfileDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @Transform(trimLowerEmail)
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @Transform(trimString)
  @IsUrl(HTTP_URL_OPTIONS)
  avatar?: string;
}

export class UpdateAvatarDto {
  @Transform(trimString)
  @IsUrl(HTTP_URL_OPTIONS)
  avatar!: string;
}

export class CreateAddressDto {
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  recipientName!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(8)
  @MaxLength(30)
  phone!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  province!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  district!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  ward!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(4)
  @MaxLength(255)
  addressDetail!: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateAddressDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  recipientName?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(8)
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  province?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  district?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  ward?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(4)
  @MaxLength(255)
  addressDetail?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}