import { Module } from '@nestjs/common';
import { MatchesModule } from '../matches/matches.module.js';
import { NewsModule } from '../news/news.module.js';
import { HomeController } from './home.controller.js';
import { HomeService } from './home.service.js';

@Module({
  imports: [MatchesModule, NewsModule],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
