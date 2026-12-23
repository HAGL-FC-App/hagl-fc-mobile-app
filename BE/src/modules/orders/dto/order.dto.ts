import { OrderStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateOrderItemDto {
  @IsOptional()
  @IsString()
  productId?: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  variantId!: string;

  @IsOptional()
  @IsString()
  productName?: string;

  @IsOptional()
  @IsString()
  variantLabel?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsNumber()
  unitPrice?: number;

  @IsOptional()
  @IsInt()
  maxStock?: number;
}

export class ShippingInfoDto {
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  recipientName!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(8)
  phone!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(4)
  address!: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  note?: string;
}

export class CreateOrderDto {
  @IsOptional()
  @IsString()
  userId?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[];

  @ValidateNested()
  @Type(() => ShippingInfoDto)
  shippingInformation!: ShippingInfoDto;

  @IsOptional()
  @IsIn(['COD', 'BANK_TRANSFER'])
  paymentMethod?: 'COD' | 'BANK_TRANSFER';

  @IsOptional()
  @IsBoolean()
  simulateFailure?: boolean;
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status!: OrderStatus;
}