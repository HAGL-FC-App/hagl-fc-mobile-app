import { IsOptional, IsString, IsUrl, MinLength } from 'class-validator';

export class CreateStaffDto {
  @IsString()
  @MinLength(1)
  fullName!: string;

  @IsString()
  @MinLength(1)
  role!: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  avatar?: string;

  @IsOptional()
  @IsString()
  biography?: string;
}

export class UpdateStaffDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  role?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  avatar?: string;

  @IsOptional()
  @IsString()
  biography?: string;
}
