import { MatchStatus } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class CreateMatchDto {
  @IsString()
  @MinLength(1)
  competitionId!: string;

  @IsString()
  @MinLength(1)
  homeTeamId!: string;

  @IsString()
  @MinLength(1)
  awayTeamId!: string;

  @IsDateString()
  kickoffAt!: string;

  @IsOptional()
  @IsString()
  venue?: string;

  @IsOptional()
  @IsEnum(MatchStatus)
  status?: MatchStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  homeScore?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  awayScore?: number;
}

export class UpdateMatchDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  competitionId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  homeTeamId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  awayTeamId?: string;

  @IsOptional()
  @IsDateString()
  kickoffAt?: string;

  @IsOptional()
  @IsString()
  venue?: string;

  @IsOptional()
  @IsEnum(MatchStatus)
  status?: MatchStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  homeScore?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  awayScore?: number;
}
