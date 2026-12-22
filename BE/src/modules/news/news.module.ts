import { Module } from '@nestjs/common';
import { AdminJwtGuard } from '../../auth/admin-jwt.guard.js';
import { AdminNewsController, NewsController } from './news.controller.js';
import { NewsService } from './news.service.js';

@Module({
  controllers: [NewsController, AdminNewsController],
  providers: [NewsService, AdminJwtGuard],
  exports: [NewsService],
})
export class NewsModule {}
