import {
  NewsIntakeController,
  WorkflowGuard,
} from './news-intake.controller.js';
import { Module } from '@nestjs/common';
import { AdminJwtGuard } from '../../auth/admin-jwt.guard.js';
import { AdminNewsController, NewsController } from './news.controller.js';
import { NewsService } from './news.service.js';

@Module({
  controllers: [NewsController, AdminNewsController, NewsIntakeController],
  providers: [NewsService, AdminJwtGuard, WorkflowGuard],
  exports: [NewsService],
})
export class NewsModule {}
