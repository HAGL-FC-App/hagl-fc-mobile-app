import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminJwtGuard } from '../../auth/admin-jwt.guard.js';
import { CreateMatchDto, UpdateMatchDto } from './dto/match.dto.js';
import {
  ReplaceMatchEventsDto,
  ReplaceMatchLineupsDto,
} from './dto/match-details.dto.js';
import { MatchesService } from './matches.service.js';

@Controller('matches')
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Get()
  list(
    @Query()
    query: {
      page?: string;
      limit?: string;
      competitionId?: string;
      status?: string;
      from?: string;
      to?: string;
    },
  ) {
    return this.matchesService.list(query);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.matchesService.findById(id);
  }
}

@Controller('admin/matches')
@UseGuards(AdminJwtGuard)
export class AdminMatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Get()
  list(
    @Query()
    query: {
      page?: string;
      limit?: string;
      competitionId?: string;
      status?: string;
    },
  ) {
    return this.matchesService.listAdmin(query);
  }

  @Post()
  create(@Body() dto: CreateMatchDto) {
    return this.matchesService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateMatchDto) {
    return this.matchesService.update(id, dto);
  }

  @Patch(':id/confirm')
  confirmResult(@Param('id') id: string) {
    return this.matchesService.confirmResult(id);
  }

  @Put(':id/lineups')
  replaceLineups(@Param('id') id: string, @Body() dto: ReplaceMatchLineupsDto) {
    return this.matchesService.replaceLineups(id, dto.lineups);
  }

  @Put(':id/events')
  replaceEvents(@Param('id') id: string, @Body() dto: ReplaceMatchEventsDto) {
    return this.matchesService.replaceEvents(id, dto.events);
  }
}
