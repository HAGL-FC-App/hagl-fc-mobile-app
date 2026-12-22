import { MatchesService } from '../matches/matches.service.js';
import { NewsService } from '../news/news.service.js';
import { HomeService } from './home.service.js';

describe('HomeService', () => {
  it('combines the latest club match, upcoming fixtures, and featured news', async () => {
    const matchesService = {
      getLatestForPrimaryClub: vi.fn().mockResolvedValue({ id: 'latest' }),
      getUpcomingForPrimaryClub: vi.fn().mockResolvedValue([{ id: 'next' }]),
    } as unknown as MatchesService;
    const newsService = {
      listFeaturedPublic: vi.fn().mockResolvedValue([{ id: 'news' }]),
    } as unknown as NewsService;
    const service = new HomeService(matchesService, newsService);

    await expect(service.getHome()).resolves.toEqual({
      latestMatch: { id: 'latest' },
      upcomingMatches: [{ id: 'next' }],
      featuredNews: [{ id: 'news' }],
    });
  });
});
