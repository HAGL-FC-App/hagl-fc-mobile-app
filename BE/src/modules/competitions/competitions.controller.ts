import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AdminJwtGuard } from '../../auth/admin-jwt.guard.js';
import {
  CreateCompetitionDto,
  UpdateCompetitionDto,
} from './dto/competition.dto.js';
import { CreateTeamDto, UpdateTeamDto } from './dto/team.dto.js';
import { CompetitionsService } from './competitions.service.js';

@Controller('competitions')
export class CompetitionsController {
  constructor(private readonly competitionsService: CompetitionsService) {}

  @Get(':competitionId/standings')
  getStandings(@Param('competitionId') competitionId: string) {
    return this.competitionsService.getStandings(competitionId);
  }

  @Get(':competitionId/club-overview')
  getClubOverview(@Param('competitionId') competitionId: string) {
    return this.competitionsService.getClubOverview(competitionId);
  }
}

@Controller('admin/teams')
@UseGuards(AdminJwtGuard)
export class AdminTeamsController {
  constructor(private readonly competitionsService: CompetitionsService) {}

  @Get()
  list() {
    return this.competitionsService.listTeams();
  }

  @Post()
  create(@Body() dto: CreateTeamDto) {
    return this.competitionsService.createTeam(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTeamDto) {
    return this.competitionsService.updateTeam(id, dto);
  }
}

@Controller('admin/competitions')
@UseGuards(AdminJwtGuard)
export class AdminCompetitionsController {
  constructor(private readonly competitionsService: CompetitionsService) {}

  @Get()
  list() {
    return this.competitionsService.listCompetitions();
  }

  @Post()
  create(@Body() dto: CreateCompetitionDto) {
    return this.competitionsService.createCompetition(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCompetitionDto) {
    return this.competitionsService.updateCompetition(id, dto);
  }
}
