import { Module } from '@nestjs/common';
import {
  AdminCompetitionsController,
  AdminTeamsController,
  CompetitionsController,
} from './competitions.controller.js';
import { CompetitionsService } from './competitions.service.js';

@Module({
  controllers: [
    CompetitionsController,
    AdminTeamsController,
    AdminCompetitionsController,
  ],
  providers: [CompetitionsService],
})
export class CompetitionsModule {}
