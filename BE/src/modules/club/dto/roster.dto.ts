import { IsString, MinLength } from 'class-validator';
import { CreatePlayerDto } from './player.dto.js';
import { CreateStaffDto } from './staff.dto.js';

export class CreateRosterPlayerDto extends CreatePlayerDto {
  @IsString()
  @MinLength(1)
  teamId!: string;
}

export class CreateRosterStaffDto extends CreateStaffDto {
  @IsString()
  @MinLength(1)
  teamId!: string;
}
