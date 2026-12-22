import { MatchEventType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class MatchLineupEntryDto {
  @IsString()
  @MinLength(1)
  playerId!: string;

  @IsString()
  @MinLength(1)
  teamId!: string;

  @IsInt()
  @Min(1)
  shirtNumber!: number;

  @IsString()
  @MinLength(1)
  position!: string;

  @IsOptional()
  @IsBoolean()
  isStarting?: boolean;

  @IsOptional()
  @IsString()
  formationPosition?: string;
}

export class ReplaceMatchLineupsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MatchLineupEntryDto)
  lineups!: MatchLineupEntryDto[];
}

export class MatchEventEntryDto {
  @IsString()
  @MinLength(1)
  teamId!: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  playerId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  relatedPlayerId?: string;

  @IsEnum(MatchEventType)
  eventType!: MatchEventType;

  @IsInt()
  @Min(0)
  minute!: number;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateMatchEventDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  teamId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  playerId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  relatedPlayerId?: string;

  @IsOptional()
  @IsEnum(MatchEventType)
  eventType?: MatchEventType;

  @IsOptional()
  @IsInt()
  @Min(0)
  minute?: number;

  @IsOptional()
  @IsString()
  description?: string;
}

export class ReplaceMatchEventsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MatchEventEntryDto)
  events!: MatchEventEntryDto[];
}
