import { Match, NewsItem, StoryItem } from '../types/models';
import { API_CONFIG, apiRequest } from './apiClient';
import { MOCK_MATCHES, MOCK_NEWS, MOCK_STORIES } from './mockDatabase';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const matchService = {
  async getMatches(): Promise<Match[]> {
    if (!API_CONFIG.useMock) {
      return apiRequest<Match[]>('/matches');
    }
    await delay(400);
    return MOCK_MATCHES;
  },

  async getMatchById(id: string): Promise<Match | undefined> {
    if (!API_CONFIG.useMock) {
      return apiRequest<Match>(`/matches/${id}`);
    }
    await delay(250);
    return MOCK_MATCHES.find((m) => m.id === id);
  },

  async getStories(): Promise<StoryItem[]> {
    if (!API_CONFIG.useMock) {
      return apiRequest<StoryItem[]>('/stories');
    }
    await delay(250);
    return MOCK_STORIES;
  },

  async getNews(): Promise<NewsItem[]> {
    if (!API_CONFIG.useMock) {
      return apiRequest<NewsItem[]>('/news');
    }
    await delay(300);
    return MOCK_NEWS;
  },
};
