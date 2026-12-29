import { MatchStatus } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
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

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, {
    message: 'kickoffAt requires a full date and kickoff time.',
  })
  kickoffAt!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  matchday?: number | null;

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
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, {
    message: 'kickoffAt requires a full date and kickoff time.',
  })
  kickoffAt?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  matchday?: number | null;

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
