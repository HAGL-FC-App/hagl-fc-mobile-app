import { Module } from '@nestjs/common';
import {
  AdminCompetitionsController,
  AdminTeamsController,
  CompetitionsController,
  TeamsController,
} from './competitions.controller.js';
import { CompetitionsService } from './competitions.service.js';

@Module({
  controllers: [
    CompetitionsController,
    AdminTeamsController,
    AdminCompetitionsController,
    TeamsController,
  ],
  providers: [CompetitionsService],
})
export class CompetitionsModule {}
