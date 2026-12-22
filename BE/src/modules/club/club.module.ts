import { Module } from '@nestjs/common';
import { AdminClubController, ClubController } from './club.controller.js';
import { ClubService } from './club.service.js';

@Module({
  controllers: [ClubController, AdminClubController],
  providers: [ClubService],
})
export class ClubModule {}
