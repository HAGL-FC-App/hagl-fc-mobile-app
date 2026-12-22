import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminJwtGuard } from '../../auth/admin-jwt.guard.js';
import { CreatePlayerDto, UpdatePlayerDto } from './dto/player.dto.js';
import {
  CreateRosterPlayerDto,
  CreateRosterStaffDto,
} from './dto/roster.dto.js';
import { CreateStaffDto, UpdateStaffDto } from './dto/staff.dto.js';
import { ClubService } from './club.service.js';

@Controller('club')
export class ClubController {
  constructor(private readonly clubService: ClubService) {}

  @Get('players')
  listPlayers(
    @Query()
    query: {
      page?: string;
      limit?: string;
      search?: string;
      position?: string;
      status?: string;
    },
  ) {
    return this.clubService.listPlayers(query);
  }

  @Get('players/:id')
  getPlayer(@Param('id') id: string) {
    return this.clubService.findPlayer(id);
  }

  @Get('staff')
  listStaff() {
    return this.clubService.listStaff();
  }
}

@Controller('admin/club')
@UseGuards(AdminJwtGuard)
export class AdminClubController {
  constructor(private readonly clubService: ClubService) {}

  @Get('players')
  listPlayers() {
    return this.clubService.listAdminPlayers();
  }

  @Post('players')
  createPlayer(@Body() dto: CreatePlayerDto) {
    return this.clubService.createPlayer(dto);
  }

  @Patch('players/:id')
  updatePlayer(@Param('id') id: string, @Body() dto: UpdatePlayerDto) {
    return this.clubService.updatePlayer(id, dto);
  }

  @Get('staff')
  listStaff() {
    return this.clubService.listAdminStaff();
  }

  @Post('staff')
  createStaff(@Body() dto: CreateStaffDto) {
    return this.clubService.createStaff(dto);
  }

  @Patch('staff/:id')
  updateStaff(@Param('id') id: string, @Body() dto: UpdateStaffDto) {
    return this.clubService.updateStaff(id, dto);
  }

  @Delete('staff/:id')
  async removeStaff(@Param('id') id: string) {
    await this.clubService.removeStaff(id);
    return { deleted: true };
  }
}

@Controller('players')
export class PlayersController {
  constructor(private readonly clubService: ClubService) {}

  @Get()
  list(
    @Query()
    query: {
      page?: string;
      limit?: string;
      teamId?: string;
      position?: string;
      search?: string;
    },
  ) {
    return this.clubService.listPublicPlayers(query);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.clubService.findPublicPlayer(id);
  }
}

@Controller('staff')
export class StaffController {
  constructor(private readonly clubService: ClubService) {}

  @Get()
  list(@Query('teamId') teamId?: string) {
    return this.clubService.listPublicStaff(teamId);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.clubService.findPublicStaff(id);
  }
}

@Controller('admin/players')
@UseGuards(AdminJwtGuard)
export class AdminPlayersController {
  constructor(private readonly clubService: ClubService) {}

  @Get()
  list(@Query('teamId') teamId?: string) {
    return this.clubService.listRosterPlayers(teamId);
  }

  @Post()
  create(@Body() dto: CreateRosterPlayerDto) {
    return this.clubService.createRosterPlayer(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePlayerDto) {
    return this.clubService.updateRosterPlayer(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.clubService.removeRosterPlayer(id);
    return { deleted: true };
  }
}

@Controller('admin/staff')
@UseGuards(AdminJwtGuard)
export class AdminStaffController {
  constructor(private readonly clubService: ClubService) {}

  @Get()
  list(@Query('teamId') teamId?: string) {
    return this.clubService.listRosterStaff(teamId);
  }

  @Post()
  create(@Body() dto: CreateRosterStaffDto) {
    return this.clubService.createRosterStaff(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateStaffDto) {
    return this.clubService.updateRosterStaff(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.clubService.removeRosterStaff(id);
    return { deleted: true };
  }
}
