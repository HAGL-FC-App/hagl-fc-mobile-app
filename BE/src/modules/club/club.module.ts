import { Module } from '@nestjs/common';
import {
  AdminClubController,
  AdminPlayersController,
  AdminStaffController,
  ClubController,
  PlayersController,
  StaffController,
} from './club.controller.js';
import { ClubService } from './club.service.js';

@Module({
  controllers: [
    ClubController,
    AdminClubController,
    PlayersController,
    StaffController,
    AdminPlayersController,
    AdminStaffController,
  ],
  providers: [ClubService],
})
export class ClubModule {}
