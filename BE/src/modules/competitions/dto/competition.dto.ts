import {
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  MinLength,
} from 'class-validator';

export class CreateCompetitionDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsString()
  @MinLength(1)
  season!: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  logo?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  currentMatchday?: number;
}

export class UpdateCompetitionDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  season?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  logo?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  currentMatchday?: number;
}
