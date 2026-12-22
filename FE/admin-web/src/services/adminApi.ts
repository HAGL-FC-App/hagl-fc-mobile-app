export type AdminMatchStatus =
  | 'UPCOMING'
  | 'LIVE'
  | 'FINISHED'
  | 'POSTPONED'
  | 'CANCELLED';

export interface AdminMatchEvent {
  id: string;
  type: 'GOAL' | 'YELLOW_CARD' | 'RED_CARD' | 'SUB' | 'VAR';
  minute: number;
  playerName: string;
  team: 'HOME' | 'AWAY';
}

export interface AdminMatch {
  id: string;
  homeTeamId?: string;
  awayTeamId?: string;
  competitionId?: string;
  homeTeam: string;
  awayTeam: string;
  competition: string;
  round: string;
  date: string;
  venue: string;
  status: AdminMatchStatus;
  homeScore?: number;
  awayScore?: number;
  minute?: string;
  lastUpdatedAt?: string;
  events: AdminMatchEvent[];
  publishedToFanApp: boolean;
  isSimulation: boolean;
}

export interface ActivityLog {
  id: string;
  actor: string;
  timestamp: string;
  action: string;
  target: string;
  result: 'SUCCESS' | 'FAILED';
  before?: string;
  after?: string;
}

const MATCHES_KEY = 'hagl-admin-matches-v1';
const ACTIVITIES_KEY = 'hagl-admin-activities-v1';
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1';

interface ApiEnvelope<T> {
  statusCode: number;
  data: T | null;
}

interface ApiReference {
  id: string;
  name: string;
}

interface ApiMatch {
  id: string;
  homeTeamId?: string;
  awayTeamId?: string;
  competitionId?: string;
  homeTeam?: string | { id?: string; name?: string };
  awayTeam?: string | { id?: string; name?: string };
  competition?: string | { id?: string; name?: string };
  round?: string | null;
  kickoffAt?: string;
  date?: string;
  venue?: string | null;
  status: string;
  homeScore?: number | null;
  awayScore?: number | null;
  matchMinute?: number | string | null;
  liveDataUpdatedAt?: string | null;
  isSimulation?: boolean;
  publishedToFanApp?: boolean;
  events?: Array<{
    id: string;
    eventType?: string;
    type?: string;
    minute: number;
    player?: { fullName?: string } | null;
    teamId?: string;
    team?: { id?: string };
  }>;
}

interface ApiPlayer {
  id: string;
  fullName: string;
  teamId: string;
}

const initialMatches: AdminMatch[] = [
  {
    id: 'm-14',
    homeTeam: 'Hoàng Anh Gia Lai',
    awayTeam: 'Thép Xanh Nam Định',
    competition: 'LPBank V.League 1',
    round: 'Vòng 14',
    date: '2026-12-20T17:00:00+07:00',
    venue: 'SVĐ Pleiku, Gia Lai',
    status: 'UPCOMING',
    events: [],
    publishedToFanApp: false,
    isSimulation: true,
  },
  {
    id: 'm-13',
    homeTeam: 'Hoàng Anh Gia Lai',
    awayTeam: 'Hà Nội FC',
    competition: 'LPBank V.League 1',
    round: 'Vòng 13',
    date: '2026-12-08T17:00:00+07:00',
    venue: 'SVĐ Pleiku, Gia Lai',
    status: 'FINISHED',
    homeScore: 2,
    awayScore: 1,
    events: [
      { id: 'ev-1', type: 'GOAL', minute: 34, playerName: 'Châu Ngọc Quang', team: 'HOME' },
      { id: 'ev-2', type: 'GOAL', minute: 52, playerName: 'Nguyễn Văn Quyết', team: 'AWAY' },
      { id: 'ev-3', type: 'GOAL', minute: 78, playerName: 'Washington Brandão', team: 'HOME' },
    ],
    publishedToFanApp: true,
    isSimulation: true,
  },
];

const initialActivities: ActivityLog[] = [
  {
    id: 'LOG-20261216-001',
    actor: 'Nguyễn Minh Anh',
    timestamp: '2026-12-16T10:30:00+07:00',
    action: 'Cập nhật lịch thi đấu',
    target: 'Trận HAGL vs Thép Xanh Nam Định',
    result: 'SUCCESS',
    before: 'Ngày thi đấu: 19/12/2026',
    after: 'Ngày thi đấu: 20/12/2026',
  },
  {
    id: 'LOG-20261215-014',
    actor: 'Trần Thu Hà',
    timestamp: '2026-12-15T16:12:00+07:00',
    action: 'Duyệt bài viết',
    target: 'Thông báo hội viên tháng 12',
    result: 'SUCCESS',
  },
];

function readLocal<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Lỗi không xác định';
    throw new Error(`Không thể đọc dữ liệu Admin cục bộ: ${reason}`);
  }
}

function writeLocal<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function setAdminAccessToken(token: string | null) {
  if (token) {
    sessionStorage.setItem('hagl-admin-access-token', token);
  } else {
    sessionStorage.removeItem('hagl-admin-access-token');
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = sessionStorage.getItem('hagl-admin-access-token');
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message =
      typeof body.message === 'string'
        ? body.message
        : Array.isArray(body.message)
          ? body.message.join(', ')
          : `Yêu cầu thất bại (${response.status}).`;
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  const body = (await response.json()) as T | ApiEnvelope<T>;
  if (
    typeof body === 'object' &&
    body !== null &&
    'statusCode' in body &&
    'data' in body
  ) {
    if (body.data === null) return undefined as T;
    return body.data;
  }
  return body as T;
}

function nameOf(value: ApiMatch['homeTeam'] | ApiMatch['competition']): string {
  if (typeof value === 'string') return value;
  return value?.name ?? '';
}

function eventTypeFromApi(type: string): AdminMatchEvent['type'] {
  switch (type) {
    case 'GOAL':
    case 'OWN_GOAL':
    case 'PENALTY':
      return 'GOAL';
    case 'YELLOW_CARD':
    case 'RED_CARD':
    case 'VAR':
      return type;
    case 'SUB':
    case 'SUBSTITUTION':
      return 'SUB';
    default:
      throw new Error(`Loại sự kiện trận đấu không được hỗ trợ: ${type}`);
  }
}

function statusFromApi(status: string): AdminMatchStatus {
  if (status === 'SCHEDULED') return 'UPCOMING';
  if (
    status === 'UPCOMING' ||
    status === 'LIVE' ||
    status === 'FINISHED' ||
    status === 'POSTPONED' ||
    status === 'CANCELLED'
  ) {
    return status;
  }
  throw new Error(`Trạng thái trận đấu từ máy chủ không được hỗ trợ: ${status}`);
}

function normalizeMatch(match: ApiMatch): AdminMatch {
  const homeTeam = typeof match.homeTeam === 'string' ? undefined : match.homeTeam;
  const awayTeam = typeof match.awayTeam === 'string' ? undefined : match.awayTeam;
  const competition = typeof match.competition === 'string' ? undefined : match.competition;
  const homeTeamId = match.homeTeamId ?? homeTeam?.id;
  const awayTeamId = match.awayTeamId ?? awayTeam?.id;
  const status = statusFromApi(match.status);

  return {
    id: match.id,
    homeTeamId,
    awayTeamId,
    competitionId: match.competitionId ?? competition?.id,
    homeTeam: nameOf(match.homeTeam),
    awayTeam: nameOf(match.awayTeam),
    competition: nameOf(match.competition),
    round: match.round ?? '',
    date: match.kickoffAt ?? match.date ?? '',
    venue: match.venue ?? '',
    status,
    homeScore: match.homeScore ?? undefined,
    awayScore: match.awayScore ?? undefined,
    minute:
      match.matchMinute == null ? undefined : String(match.matchMinute),
    lastUpdatedAt: match.liveDataUpdatedAt ?? undefined,
    events: (match.events ?? []).map((event) => {
      const eventTeamId = event.teamId ?? event.team?.id;
      if (!homeTeamId || !awayTeamId || !eventTeamId) {
        throw new Error('Dữ liệu trận đấu thiếu ID đội bóng cho sự kiện.');
      }
      if (eventTeamId !== homeTeamId && eventTeamId !== awayTeamId) {
        throw new Error(`Sự kiện ${event.id} không thuộc hai đội của trận đấu.`);
      }
      return {
        id: event.id,
        type: eventTypeFromApi(event.eventType ?? event.type ?? 'GOAL'),
        minute: event.minute,
        playerName: event.player?.fullName ?? '',
        team: eventTeamId === homeTeamId ? 'HOME' : 'AWAY',
      };
    }),
    publishedToFanApp: match.publishedToFanApp ?? false,
    isSimulation:
      match.isSimulation === true ||
      (status === 'LIVE' && match.isSimulation !== false),
  };
}

async function resolveReferenceId(
  endpoint: '/teams' | '/competitions',
  id: string | undefined,
  name: string
) {
  if (id) return id;
  const records = await request<ApiReference[]>(endpoint);
  const normalizedName = name.trim().toLocaleLowerCase();
  const record = records.find(
    (item) => item.name.trim().toLocaleLowerCase() === normalizedName
  );
  if (!record) {
    throw new Error(`Không tìm thấy "${name}" trong dữ liệu ${endpoint === '/teams' ? 'đội bóng' : 'giải đấu'}.`);
  }
  return record.id;
}

async function toApiMatch(match: AdminMatch) {
  const [homeTeamId, awayTeamId, competitionId] = await Promise.all([
    resolveReferenceId('/teams', match.homeTeamId, match.homeTeam),
    resolveReferenceId('/teams', match.awayTeamId, match.awayTeam),
    resolveReferenceId('/competitions', match.competitionId, match.competition),
  ]);
  return {
    homeTeamId,
    awayTeamId,
    competitionId,
    round: match.round,
    kickoffAt: match.date,
    venue: match.venue,
    status: match.status === 'UPCOMING' ? 'SCHEDULED' : match.status,
  };
}

function recordActivity(action: string, target: string, before?: string, after?: string) {
  const logs = readLocal(ACTIVITIES_KEY, initialActivities);
  logs.unshift({
    id: `LOG-${Date.now()}`,
    actor: 'Nguyễn Minh Anh',
    timestamp: new Date().toISOString(),
    action,
    target,
    result: 'SUCCESS',
    before,
    after,
  });
  writeLocal(ACTIVITIES_KEY, logs);
}

export const adminApi = {
  isMockMode: USE_MOCK,

  async listMatches() {
    if (!USE_MOCK) {
      const matches = await request<ApiMatch[]>('/admin/matches');
      return matches.map(normalizeMatch);
    }
    return readLocal(MATCHES_KEY, initialMatches);
  },

  async listActivities() {
    if (!USE_MOCK) return request<ActivityLog[]>('/admin/activity-logs');
    return readLocal(ACTIVITIES_KEY, initialActivities);
  },

  async saveMatch(match: AdminMatch) {
    if (!USE_MOCK) {
      const isNew = match.id.startsWith('new-');
      const saved = await request<ApiMatch>(
        isNew ? '/admin/matches' : `/admin/matches/${match.id}`,
        {
          method: isNew ? 'POST' : 'PATCH',
          body: JSON.stringify(await toApiMatch(match)),
        }
      );
      return normalizeMatch({
        ...saved,
        publishedToFanApp: saved.publishedToFanApp ?? match.publishedToFanApp,
      });
    }
    const matches = readLocal(MATCHES_KEY, initialMatches);
    const existing = matches.find((item) => item.id === match.id);
    const next = existing
      ? matches.map((item) => (item.id === match.id ? match : item))
      : [match, ...matches];
    writeLocal(MATCHES_KEY, next);
    recordActivity(
      existing ? 'Chỉnh sửa trận đấu' : 'Tạo trận đấu',
      `${match.homeTeam} vs ${match.awayTeam}`
    );
    return match;
  },

  async deleteMatch(match: AdminMatch) {
    if (!USE_MOCK) {
      await request<void>(`/admin/matches/${match.id}`, { method: 'DELETE' });
      return;
    }
    const matches = readLocal(MATCHES_KEY, initialMatches).filter((item) => item.id !== match.id);
    writeLocal(MATCHES_KEY, matches);
    recordActivity('Xóa trận đấu', `${match.homeTeam} vs ${match.awayTeam}`);
  },

  async saveResult(match: AdminMatch) {
    if (!USE_MOCK) {
      const [apiMatch, teams, players] = await Promise.all([
        request<ApiMatch>(`/admin/matches/${match.id}`),
        request<ApiReference[]>('/teams'),
        request<ApiPlayer[]>('/players'),
      ]);
      const homeTeamId =
        apiMatch.homeTeamId ??
        (typeof apiMatch.homeTeam === 'object' ? apiMatch.homeTeam?.id : undefined) ??
        teams.find((team) => team.name === match.homeTeam)?.id;
      const awayTeamId =
        apiMatch.awayTeamId ??
        (typeof apiMatch.awayTeam === 'object' ? apiMatch.awayTeam?.id : undefined) ??
        teams.find((team) => team.name === match.awayTeam)?.id;
      if (!homeTeamId || !awayTeamId) {
        throw new Error('Không thể xác định đội bóng của trận đấu để lưu sự kiện.');
      }
      const events = match.events.map((event) => {
        const teamId = event.team === 'HOME' ? homeTeamId : awayTeamId;
        const player = players.find(
          (item) =>
            item.teamId === teamId &&
            item.fullName.trim().toLocaleLowerCase() === event.playerName.trim().toLocaleLowerCase()
        );
        if (!player) {
          throw new Error(`Không tìm thấy cầu thủ "${event.playerName}" trong đội hình.`);
        }
        return {
          ...(event.id.startsWith('event-') ? {} : { id: event.id }),
          teamId,
          playerId: player.id,
          eventType: event.type === 'SUB' ? 'SUBSTITUTION' : event.type,
          minute: event.minute,
        };
      });
      const saved = await request<ApiMatch>(`/admin/matches/${match.id}/result`, {
        method: 'PUT',
        body: JSON.stringify({
          status: 'FINISHED',
          homeScore: match.homeScore,
          awayScore: match.awayScore,
          events,
        }),
      });
      return normalizeMatch({ ...saved, publishedToFanApp: false });
    }
    const saved = { ...match, publishedToFanApp: false };
    const matches = readLocal(MATCHES_KEY, initialMatches).map((item) =>
      item.id === match.id ? saved : item
    );
    writeLocal(MATCHES_KEY, matches);
    recordActivity('Cập nhật kết quả', `${match.homeTeam} vs ${match.awayTeam}`);
    return saved;
  },

  async publishMatch(match: AdminMatch) {
    if (!USE_MOCK) {
      const published = await request<ApiMatch>(`/admin/matches/${match.id}/publish`, {
        method: 'PATCH',
      });
      return normalizeMatch({ ...published, publishedToFanApp: true });
    }
    const published = { ...match, publishedToFanApp: true };
    const matches = readLocal(MATCHES_KEY, initialMatches).map((item) =>
      item.id === match.id ? published : item
    );
    writeLocal(MATCHES_KEY, matches);
    recordActivity('Xuất bản kết quả lên Fan App', `${match.homeTeam} vs ${match.awayTeam}`);
    return published;
  },
};
