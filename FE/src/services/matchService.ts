import { Match, MatchEvent, NewsItem, StoryItem } from '../types/models';
import { API_CONFIG, apiRequest } from './apiClient';
import { MOCK_MATCHES, MOCK_NEWS, MOCK_STORIES } from './mockDatabase';

type Relation = string | { id?: string; name?: string; fullName?: string };

interface ApiMatchEvent {
  id: string;
  eventType?: string;
  type?: string;
  minute: number | string;
  description?: string | null;
  player?: { fullName?: string } | null;
  relatedPlayer?: { fullName?: string } | null;
  teamId?: string;
}

interface ApiLineup {
  shirtNumber?: number;
  position?: string;
  isStarting?: boolean;
  player?: { fullName?: string };
}

interface ApiMatch {
  id: string;
  homeTeam?: Relation;
  awayTeam?: Relation;
  homeTeamId?: string;
  awayTeamId?: string;
  competition?: Relation;
  competitionName?: string;
  round?: string | null;
  kickoffAt?: string;
  date?: string;
  venue?: string | null;
  status: string;
  homeScore?: number | null;
  awayScore?: number | null;
  matchMinute?: number | string | null;
  minute?: number | string | null;
  liveDataUpdatedAt?: string | null;
  isSimulation?: boolean;
  events?: ApiMatchEvent[];
  lineups?: ApiLineup[];
  formation?: string | null;
  sourceRef?: string | null;
}

interface ApiNews {
  id: string;
  title: string;
  category?: string | { name?: string };
  publishedAt?: string | null;
  createdAt?: string;
  thumbnail?: string | null;
  summary?: string | null;
  content?: string;
  sourceRef?: string | null;
}

interface ApiStory {
  id: string;
  title: string;
  description?: string | null;
  mediaUrl?: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  mediaType?: 'IMAGE' | 'VIDEO';
  publishedAt?: string;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function relationName(value: Relation | undefined, fallback = ''): string {
  if (typeof value === 'string') return value;
  return value?.name ?? value?.fullName ?? fallback;
}

function normalizeStatus(status: string): Match['status'] {
  switch (status) {
    case 'SCHEDULED':
    case 'UPCOMING':
      return 'UPCOMING';
    case 'LIVE':
      return 'LIVE';
    case 'FINISHED':
      return 'FINISHED';
    case 'POSTPONED':
      return 'POSTPONED';
    case 'CANCELLED':
      return 'CANCELLED';
    default:
      throw new Error(`Trạng thái trận đấu từ máy chủ không được hỗ trợ: ${status}`);
  }
}

function normalizeEvent(event: ApiMatchEvent, match: ApiMatch): MatchEvent {
  const rawType = event.eventType ?? event.type ?? 'GOAL';
  const type: MatchEvent['type'] =
    rawType === 'SUBSTITUTION'
      ? 'SUB'
      : rawType === 'YELLOW_CARD' || rawType === 'RED_CARD' || rawType === 'VAR'
        ? rawType
        : 'GOAL';
  const team =
    event.teamId && event.teamId === match.awayTeamId
      ? 'AWAY'
      : event.teamId && event.teamId === match.homeTeamId
        ? 'HOME'
        : undefined;

  return {
    id: event.id,
    minute: String(event.minute),
    type,
    playerName: event.player?.fullName ?? event.description ?? '',
    assistBy: event.relatedPlayer?.fullName ?? undefined,
    team,
  };
}

function normalizeMatch(match: ApiMatch): Match {
  const status = normalizeStatus(match.status);
  const lineups = match.lineups ?? [];
  const events = match.events ?? [];

  return {
    id: match.id,
    homeTeam: relationName(match.homeTeam, 'Đội nhà'),
    awayTeam: relationName(match.awayTeam, 'Đội khách'),
    competition: relationName(match.competition, match.competitionName),
    round: match.round ?? '',
    date: match.kickoffAt ?? match.date ?? '',
    venue: match.venue ?? '',
    status,
    homeScore: match.homeScore ?? undefined,
    awayScore: match.awayScore ?? undefined,
    minute:
      match.matchMinute == null && match.minute == null
        ? undefined
        : String(match.matchMinute ?? match.minute),
    lastUpdatedAt: match.liveDataUpdatedAt ?? undefined,
    isSimulation:
      match.isSimulation === true || (status === 'LIVE' && match.isSimulation !== false),
    events: events.map((event) => normalizeEvent(event, match)),
    lineup: lineups.length
      ? {
          formation: match.formation ?? '',
          startingXI: lineups
            .filter((slot) => slot.isStarting)
            .map((slot) => ({
              number: slot.shirtNumber ?? 0,
              name: slot.player?.fullName ?? '',
              role: slot.position ?? '',
            })),
          substitutes: lineups
            .filter((slot) => !slot.isStarting)
            .map((slot) => ({
              number: slot.shirtNumber ?? 0,
              name: slot.player?.fullName ?? '',
              role: slot.position ?? '',
            })),
        }
      : undefined,
    sourceRef: match.sourceRef ?? '',
  };
}

function normalizeNews(item: ApiNews): NewsItem {
  return {
    id: item.id,
    title: item.title,
    category: relationName(item.category, 'Tin tức'),
    publishedAt: item.publishedAt ?? item.createdAt ?? '',
    thumbnail: item.thumbnail ?? '',
    summary: item.summary ?? '',
    content: item.content ?? '',
    sourceRef: item.sourceRef ?? '',
  };
}

function sortMatches(matches: Match[]): Match[] {
  const priority: Record<Match['status'], number> = {
    LIVE: 0,
    UPCOMING: 1,
    FINISHED: 2,
    POSTPONED: 3,
    CANCELLED: 4,
  };
  return [...matches].sort((a, b) => {
    const statusOrder = priority[a.status] - priority[b.status];
    if (statusOrder !== 0) return statusOrder;
    const dateOrder = new Date(a.date).getTime() - new Date(b.date).getTime();
    return a.status === 'FINISHED' ? -dateOrder : dateOrder;
  });
}

function normalizeStory(item: ApiStory): StoryItem {
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? '',
    mediaUrl: item.mediaUrl ?? item.imageUrl ?? item.videoUrl ?? '',
    publishedAt: item.publishedAt ?? '',
    mediaType: item.mediaType ?? (item.videoUrl ? 'VIDEO' : 'IMAGE'),
  };
}

export const matchService = {
  async getMatches(): Promise<Match[]> {
    if (!API_CONFIG.useMock) {
      const matches = await apiRequest<ApiMatch[]>('/matches?page=1&limit=100');
      return sortMatches(matches.map(normalizeMatch));
    }
    await delay(400);
    return sortMatches(MOCK_MATCHES);
  },

  async getMatchById(id: string): Promise<Match | undefined> {
    if (!API_CONFIG.useMock) {
      const [match, lineups, events] = await Promise.all([
        apiRequest<ApiMatch>(`/matches/${id}`),
        apiRequest<ApiLineup[]>(`/matches/${id}/lineups`),
        apiRequest<ApiMatchEvent[]>(`/matches/${id}/events`),
      ]);
      return normalizeMatch({
        ...match,
        lineups: match.lineups ?? lineups,
        events: match.events ?? events,
      });
    }
    await delay(250);
    return MOCK_MATCHES.find((match) => match.id === id);
  },

  async getStories(): Promise<StoryItem[]> {
    if (!API_CONFIG.useMock) {
      const stories = await apiRequest<ApiStory[]>('/moments');
      return stories.map(normalizeStory);
    }
    await delay(250);
    return MOCK_STORIES;
  },

  async getNews(): Promise<NewsItem[]> {
    if (!API_CONFIG.useMock) {
      const news = await apiRequest<ApiNews[]>('/news');
      return news.map(normalizeNews);
    }
    await delay(300);
    return MOCK_NEWS;
  },
};
