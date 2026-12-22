import { Controller, Get } from '@nestjs/common';
import { HomeService } from './home.service.js';

@Controller('home')
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Get()
  getHome() {
    return this.homeService.getHome();
  }

  @Get('latest-match')
  getLatestMatch() {
    return this.homeService.getLatestMatch();
  }

  @Get('upcoming-matches')
  getUpcomingMatches() {
    return this.homeService.getUpcomingMatches();
  }

  @Get('featured-news')
  getFeaturedNews() {
    return this.homeService.getFeaturedNews();
  }
}
