import {
  ClubOverview,
  CompetitionSummary,
  HomeData,
  Match,
  MatchEvent,
  NewsItem,
  StandingRow,
  StoryItem,
} from '../types/models';
import { API_CONFIG, ApiError, apiRequest } from './apiClient';
import { MOCK_MATCHES, MOCK_NEWS, MOCK_STORIES } from './mockDatabase';

type Relation =
  | string
  | { id?: string; name?: string; shortName?: string | null; fullName?: string; logo?: string | null; season?: string };

interface ApiMatchEvent {
  id: string;
  eventType?: string;
  type?: string;
  minute: number | string;
  description?: string | null;
  player?: { id?: string; fullName?: string; shirtNumber?: number } | null;
  relatedPlayer?: { id?: string; fullName?: string; shirtNumber?: number } | null;
  teamId?: string;
  team?: { id?: string; name?: string };
}

interface ApiLineup {
  playerId?: string;
  teamId?: string;
  shirtNumber?: number;
  position?: string;
  formationPosition?: string | null;
  isStarting?: boolean;
  player?: { id?: string; fullName?: string; shirtNumber?: number };
  team?: { id?: string; name?: string };
}

interface ApiMatch {
  id: string;
  competitionId?: string;
  homeTeam?: Relation;
  awayTeam?: Relation;
  homeTeamId?: string;
  awayTeamId?: string;
  competition?: Relation;
  competitionName?: string;
  matchday?: number | null;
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
  updatedAt?: string | null;
  resultConfirmedAt?: string | null;
  isSimulation?: boolean;
  events?: ApiMatchEvent[];
  lineups?: ApiLineup[];
  formation?: string | null;
  sourceRef?: string | null;
}

interface ApiNews {
  sourceUrl?: string;
  id: string;
  title: string;
  slug?: string;
  category?: string | { name?: string };
  publishedAt?: string | null;
  createdAt?: string;
  thumbnail?: string | null;
  summary?: string | null;
  content?: string;
  sourceRef?: string | null;
}

interface ApiHomeResponse {
  latestMatch: ApiMatch | null;
  upcomingMatches: ApiMatch[];
  featuredNews: ApiNews[];
}

interface ApiClubOverviewResponse {
  competition: CompetitionSummary;
  updatedAt?: string | null;
  club: {
    standing: StandingRow;
    form: Array<{ matchId: string; result: 'WIN' | 'DRAW' | 'LOSS' }>;
    pointsToTopThree: number | null;
  };
  liveMatch: ApiMatch | null;
  nextMatch: ApiMatch | null;
  recentResults: ApiMatch[];
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function relationName(value: Relation | undefined, fallback = ''): string {
  if (typeof value === 'string') return value;
  return value?.name ?? value?.fullName ?? fallback;
}

function relationId(value: Relation | undefined): string | undefined {
  if (typeof value === 'object' && value !== null) return value.id;
  return undefined;
}

function relationLogo(value: Relation | undefined): string | undefined {
  if (typeof value === 'object' && value !== null && value.logo) return value.logo;
  return undefined;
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

  const eventTeamId = event.teamId ?? event.team?.id;
  const homeId = match.homeTeamId ?? relationId(match.homeTeam);
  const awayId = match.awayTeamId ?? relationId(match.awayTeam);
  const team =
    eventTeamId && awayId && eventTeamId === awayId
      ? 'AWAY'
      : eventTeamId && homeId && eventTeamId === homeId
        ? 'HOME'
        : undefined;

  const extraNote =
    rawType === 'OWN_GOAL'
      ? 'Phản lưới nhà'
      : rawType === 'PENALTY'
        ? 'Phạt đền'
        : event.description ?? undefined;

  return {
    id: event.id,
    minute: String(event.minute),
    type,
    playerName: event.player?.fullName ?? event.description ?? 'Cầu thủ',
    assistBy: event.relatedPlayer?.fullName ?? undefined,
    team,
    description: extraNote,
  };
}

export function normalizeMatch(match: ApiMatch): Match {
  const status = normalizeStatus(match.status);
  const lineups = match.lineups ?? [];
  const events = match.events ?? [];
  const homeTeamId = match.homeTeamId ?? relationId(match.homeTeam);
  const awayTeamId = match.awayTeamId ?? relationId(match.awayTeam);
  const competitionObj = typeof match.competition === 'object' ? match.competition : undefined;

  return {
    id: match.id,
    competitionId: match.competitionId ?? competitionObj?.id,
    homeTeamId,
    awayTeamId,
    homeTeam: relationName(match.homeTeam, 'Đội nhà'),
    awayTeam: relationName(match.awayTeam, 'Đội khách'),
    homeTeamLogo: relationLogo(match.homeTeam),
    awayTeamLogo: relationLogo(match.awayTeam),
    competition: [relationName(match.competition, match.competitionName ?? 'Giải đấu'), competitionObj?.season].filter(Boolean).join(' '),
    round: match.matchday ? `Vòng ${match.matchday}` : (match.round ?? ''),
    date: match.kickoffAt ?? match.date ?? '',
    venue: match.venue ?? 'Đang cập nhật sân vận động',
    status,
    homeScore: status === 'UPCOMING' ? undefined : (match.homeScore ?? undefined),
    awayScore: status === 'UPCOMING' ? undefined : (match.awayScore ?? undefined),
    minute:
      match.matchMinute == null && match.minute == null
        ? undefined
        : String(match.matchMinute ?? match.minute),
    lastUpdatedAt: match.liveDataUpdatedAt ?? match.updatedAt ?? undefined,
    resultConfirmedAt: match.resultConfirmedAt ?? undefined,
    isSimulation: match.isSimulation === true,
    events: events.map((event) => normalizeEvent(event, match)),
    lineup: lineups.length
      ? {
          formation: match.formation ?? '',
          startingXI: lineups
            .filter((slot) => slot.isStarting)
            .map((slot) => ({
              playerId: slot.playerId ?? slot.player?.id,
              number: slot.shirtNumber ?? slot.player?.shirtNumber ?? 0,
              name: slot.player?.fullName ?? '',
              role: slot.formationPosition ?? slot.position ?? '',
              team:
                slot.teamId && awayTeamId && slot.teamId === awayTeamId
                  ? 'AWAY'
                  : slot.teamId && homeTeamId && slot.teamId === homeTeamId
                    ? 'HOME'
                    : undefined,
            })),
          substitutes: lineups
            .filter((slot) => !slot.isStarting)
            .map((slot) => ({
              playerId: slot.playerId ?? slot.player?.id,
              number: slot.shirtNumber ?? slot.player?.shirtNumber ?? 0,
              name: slot.player?.fullName ?? '',
              role: slot.formationPosition ?? slot.position ?? '',
              team:
                slot.teamId && awayTeamId && slot.teamId === awayTeamId
                  ? 'AWAY'
                  : slot.teamId && homeTeamId && slot.teamId === homeTeamId
                    ? 'HOME'
                    : undefined,
            })),
        }
      : undefined,
    sourceRef: match.sourceRef ?? 'Nguồn: HAGL FC / VPF',
  };
}

export function normalizeNews(item: ApiNews): NewsItem {
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    category: relationName(item.category, 'Tin tức'),
    publishedAt: item.publishedAt ?? item.createdAt ?? '',
    thumbnail: item.thumbnail ?? '',
    summary: item.summary ?? '',
    content: item.content ?? '',
    sourceRef: item.sourceRef ?? '',
    sourceUrl: item.sourceUrl,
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

function toFormLetter(result: 'WIN' | 'DRAW' | 'LOSS'): 'W' | 'D' | 'L' {
  if (result === 'WIN') return 'W';
  if (result === 'DRAW') return 'D';
  return 'L';
}

export const matchService = {
  async getHome(): Promise<HomeData> {
    if (!API_CONFIG.useMock) {
      const data = await apiRequest<ApiHomeResponse>('/home');
      return {
        latestMatch: data.latestMatch ? normalizeMatch(data.latestMatch) : null,
        upcomingMatches: (data.upcomingMatches ?? []).map(normalizeMatch),
        featuredNews: (data.featuredNews ?? []).map(normalizeNews),
      };
    }
    await delay(300);
    const finished = MOCK_MATCHES.find((m) => m.status === 'FINISHED') ?? null;
    const upcoming = MOCK_MATCHES.filter((m) => m.status === 'UPCOMING');
    return {
      latestMatch: finished,
      upcomingMatches: upcoming,
      featuredNews: MOCK_NEWS,
    };
  },

  async getMatches(): Promise<Match[]> {
    if (!API_CONFIG.useMock) {
      const matches = await apiRequest<ApiMatch[]>('/matches?page=1&limit=100');
      return sortMatches((matches ?? []).map(normalizeMatch));
    }
    await delay(400);
    return sortMatches(MOCK_MATCHES);
  },

  async getMatchById(id: string): Promise<Match | undefined> {
    if (!API_CONFIG.useMock) {
      // BE GET /matches/:id da include san events & lineups
      const raw = await apiRequest<ApiMatch>(`/matches/${id}`);
      const match = normalizeMatch(raw);

      // Neu tran sap dien ra co competitionId, lay them phong do 5 tran tu club-overview cua BE
      if (match.status === 'UPCOMING' && match.competitionId) {
        try {
          const overview = await apiRequest<ApiClubOverviewResponse>(
            `/competitions/${match.competitionId}/club-overview`
          );
          if (overview?.club?.form?.length) {
            const clubForm = overview.club.form.map((f) => toFormLetter(f.result));
            match.recentForm = {
              home: clubForm,
              away: [],
            };
          }
        } catch {
          // Bo qua neu giai dau chua co du lieu club-overview
        }
      }

      return match;
    }
    await delay(250);
    return MOCK_MATCHES.find((match) => match.id === id);
  },

  async getCompetitions(): Promise<CompetitionSummary[]> {
    if (!API_CONFIG.useMock) {
      return apiRequest<CompetitionSummary[]>('/competitions');
    }
    await delay(200);
    return [
      {
        id: 'comp-vleague-2425',
        name: 'LPBank V.League 1',
        season: '2024/25',
        currentMatchday: 14,
      },
    ];
  },

  async getClubOverview(competitionId: string): Promise<ClubOverview | null> {
    if (!API_CONFIG.useMock) {
      try {
        const res = await apiRequest<ApiClubOverviewResponse>(
          `/competitions/${competitionId}/club-overview`
        );
        return {
          competition: res.competition,
          updatedAt: res.updatedAt ?? undefined,
          club: res.club,
          liveMatch: res.liveMatch ? normalizeMatch(res.liveMatch) : null,
          nextMatch: res.nextMatch ? normalizeMatch(res.nextMatch) : null,
          recentResults: (res.recentResults ?? []).map(normalizeMatch),
        };
      } catch (error) {
        if (error instanceof ApiError && (error.status === 404 || error.status === 503)) {
          return null;
        }
        throw error;
      }
    }
    return null;
  },

  async getStories(): Promise<StoryItem[]> {
    if (!API_CONFIG.useMock) {
      // BE hien chua co endpoint /moments; su dung featured news co anh lam Khoanh khac noi bat
      const news = await apiRequest<ApiNews[]>('/home/featured-news').catch(() => []);
      return (news ?? [])
        .filter((item) => Boolean(item.thumbnail))
        .map((item) => ({
          id: `story-${item.id}`,
          title: item.title,
          description: item.summary ?? item.content ?? '',
          mediaUrl: item.thumbnail ?? '',
          publishedAt: item.publishedAt ?? item.createdAt ?? '',
          mediaType: 'IMAGE' as const,
        }));
    }
    await delay(250);
    return MOCK_STORIES;
  },

  async getNews(): Promise<NewsItem[]> {
    if (!API_CONFIG.useMock) {
      const articles = new Map<string, NewsItem>();
      for (let page = 1; ; page++) {
        const batch = await apiRequest<ApiNews[]>(`/news?page=${page}&limit=100`);
        const previousSize = articles.size;
        for (const item of batch) articles.set(item.id, normalizeNews(item));
        if (batch.length < 100 || articles.size === previousSize) break;
      }
      return [...articles.values()];
    }
    await delay(300);
    return MOCK_NEWS;
  },
};
