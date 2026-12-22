import { Injectable } from '@nestjs/common';
import { MatchesService } from '../matches/matches.service.js';
import { NewsService } from '../news/news.service.js';

@Injectable()
export class HomeService {
  constructor(
    private readonly matchesService: MatchesService,
    private readonly newsService: NewsService,
  ) {}

  async getHome() {
    const [latestMatch, upcomingMatches, featuredNews] = await Promise.all([
      this.getLatestMatch(),
      this.getUpcomingMatches(),
      this.getFeaturedNews(),
    ]);
    return { latestMatch, upcomingMatches, featuredNews };
  }

  getLatestMatch() {
    return this.matchesService.getLatestForPrimaryClub();
  }

  getUpcomingMatches() {
    return this.matchesService.getUpcomingForPrimaryClub();
  }

  getFeaturedNews() {
    return this.newsService.listFeaturedPublic();
  }
}
