export type AdminMatchStatus = 'UPCOMING' | 'LIVE' | 'FINISHED';

export interface AdminMatchEvent {
  id: string;
  type: 'GOAL' | 'YELLOW_CARD' | 'RED_CARD' | 'SUB' | 'VAR';
  minute: number;
  playerName: string;
  team: 'HOME' | 'AWAY';
}

export interface AdminMatch {
  id: string;
  homeTeam: string;
  awayTeam: string;
  competition: string;
  round: string;
  date: string;
  venue: string;
  status: AdminMatchStatus;
  homeScore?: number;
  awayScore?: number;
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
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1/admin';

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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new Error(`Yêu cầu thất bại (${response.status}). Vui lòng thử lại.`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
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
    if (!USE_MOCK) return request<AdminMatch[]>('/matches');
    return readLocal(MATCHES_KEY, initialMatches);
  },

  async listActivities() {
    if (!USE_MOCK) return request<ActivityLog[]>('/activity-logs');
    return readLocal(ACTIVITIES_KEY, initialActivities);
  },

  async saveMatch(match: AdminMatch) {
    if (!USE_MOCK) {
      return request<AdminMatch>(`/matches${match.id ? `/${match.id}` : ''}`, {
        method: match.id.startsWith('new-') ? 'POST' : 'PUT',
        body: JSON.stringify(match),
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
      await request<void>(`/matches/${match.id}`, { method: 'DELETE' });
      return;
    }
    const matches = readLocal(MATCHES_KEY, initialMatches).filter((item) => item.id !== match.id);
    writeLocal(MATCHES_KEY, matches);
    recordActivity('Xóa trận đấu', `${match.homeTeam} vs ${match.awayTeam}`);
  },

  async saveResult(match: AdminMatch) {
    if (!USE_MOCK) {
      return request<AdminMatch>(`/matches/${match.id}/result`, {
        method: 'PUT',
        body: JSON.stringify(match),
      });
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
      return request<AdminMatch>(`/matches/${match.id}/publish`, { method: 'POST' });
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
