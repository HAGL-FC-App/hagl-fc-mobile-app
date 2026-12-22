import { Controller, Get, Param, Query } from '@nestjs/common';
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
