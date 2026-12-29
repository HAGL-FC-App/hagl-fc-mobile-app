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
  playerId?: string;
  team: 'HOME' | 'AWAY';
}

export interface AdminLineupEntry {
  playerId: string;
  teamId: string;
  shirtNumber: number;
  position: string;
  isStarting: boolean;
  formationPosition?: string;
  playerName?: string;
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
  resultConfirmedAt?: string | null;
  events: AdminMatchEvent[];
  lineups?: AdminLineupEntry[];
  publishedToFanApp: boolean;
  isSimulation: boolean;
}

export interface AdminTeam {
  id: string;
  name: string;
  shortName?: string | null;
  logo?: string | null;
  isPrimaryClub: boolean;
}

export interface AdminCompetition {
  id: string;
  name: string;
  season: string;
  logo?: string | null;
  currentMatchday?: number | null;
}

export type AdminPlayerPosition = 'GK' | 'DF' | 'MF' | 'FW';
export type AdminPlayerStatus = 'ACTIVE' | 'INJURED' | 'SUSPENDED' | 'RETIRED';

export interface AdminPlayer {
  id: string;
  teamId?: string;
  fullName: string;
  shirtNumber: number;
  position: AdminPlayerPosition;
  dateOfBirth?: string | null;
  nationality?: string | null;
  height?: number | null;
  weight?: number | null;
  avatar?: string | null;
  status: AdminPlayerStatus;
}

export interface AdminStaff {
  id: string;
  teamId?: string;
  fullName: string;
  role: string;
  avatar?: string | null;
}

export interface AdminNewsCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}

export interface AdminNews {
  id: string;
  categoryId: string;
  categoryName: string;
  title: string;
  slug: string;
  summary?: string | null;
  content: string;
  thumbnail?: string | null;
  authorName: string;
  status: 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED';
  isFeatured: boolean;
  publishedAt?: string | null;
  createdAt: string;
  sources?: Array<{ sourceName: string; sourceUrl: string }>;
}

export interface AdminProductCategory {
  id: string;
  name: string;
  slug: string;
}

export interface AdminProductVariant {
  id?: string;
  sku: string;
  size?: string | null;
  color?: string | null;
  price: number;
  stock: number;
}

export interface AdminProduct {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  slug: string;
  description?: string | null;
  basePrice: number;
  thumbnail?: string | null;
  status: 'AVAILABLE' | 'OUT_OF_STOCK' | 'DISCONTINUED';
  isFeatured: boolean;
  variants: AdminProductVariant[];
}

export interface AdminOrder {
  id: string;
  orderCode: string;
  recipientName: string;
  phone: string;
  shippingAddress: string;
  totalAmount: number;
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  createdAt: string;
  itemsCount: number;
}

export interface AdminUserSession {
  id: string;
  fullName: string;
  email: string;
  role: 'USER' | 'ADMIN';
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
const NEWS_KEY = 'hagl-admin-news-v1';
const PLAYERS_KEY = 'hagl-admin-players-v1';
const STAFF_KEY = 'hagl-admin-staff-v1';
const ACCESS_TOKEN_KEY = 'hagl-admin-access-token';
const REFRESH_TOKEN_KEY = 'hagl-admin-refresh-token';
const ADMIN_USER_KEY = 'hagl-admin-user';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1';

interface ApiEnvelope<T> {
  statusCode: number;
  data: T | null;
}

interface ApiMatch {
  id: string;
  homeTeamId?: string;
  awayTeamId?: string;
  competitionId?: string;
  homeTeam?: string | { id?: string; name?: string };
  awayTeam?: string | { id?: string; name?: string };
  competition?: string | { id?: string; name?: string; season?: string };
  matchday?: number | null;
  round?: string | null;
  kickoffAt?: string;
  date?: string;
  venue?: string | null;
  status: string;
  homeScore?: number | null;
  awayScore?: number | null;
  matchMinute?: number | string | null;
  liveDataUpdatedAt?: string | null;
  updatedAt?: string | null;
  resultConfirmedAt?: string | null;
  isSimulation?: boolean;
  publishedToFanApp?: boolean;
  events?: Array<{
    id: string;
    eventType?: string;
    type?: string;
    minute: number;
    description?: string | null;
    playerId?: string | null;
    player?: { id?: string; fullName?: string } | null;
    teamId?: string;
    team?: { id?: string };
  }>;
  lineups?: Array<{
    playerId: string;
    teamId: string;
    shirtNumber: number;
    position: string;
    isStarting: boolean;
    formationPosition?: string | null;
    player?: { fullName?: string };
  }>;
}

interface ApiNewsRecord {
  id: string;
  categoryId: string;
  title: string;
  slug: string;
  summary?: string | null;
  content: string;
  thumbnail?: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED';
  isFeatured: boolean;
  publishedAt?: string | null;
  createdAt: string;
  category?: { id: string; name: string };
  author?: { id: string; fullName: string };
  sources?: Array<{ sourceName: string; sourceUrl: string }>;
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

const initialNews: AdminNews[] = [
  {
    id: 'news-1',
    categoryId: 'cat-1',
    categoryName: 'Thông báo CLB',
    title: 'Thông báo hội viên tháng 12',
    slug: 'thong-bao-hoi-vien-thang-12',
    summary: 'Cập nhật quyền lợi thẻ Hội viên Vàng HAGL Fan Club tháng 12.',
    content: 'Nội dung chi tiết thông báo dành cho hội viên HAGL FC.',
    authorName: 'Trần Thu Hà',
    status: 'DRAFT',
    isFeatured: false,
    createdAt: '2026-12-15T10:00:00+07:00',
  },
  {
    id: 'news-2',
    categoryId: 'cat-2',
    categoryName: 'Tin đội bóng',
    title: 'HAGL chuẩn bị trước vòng 14',
    slug: 'hagl-chuan-bi-truoc-vong-14',
    summary: 'Toàn đội tích cực rèn chiến thuật tại Hàm Rồng.',
    content: 'HLV trưởng và các cầu thủ tập trung chuẩn bị cho vòng đấu tiếp theo tại SVĐ Pleiku.',
    authorName: 'Lê Hoàng',
    status: 'PUBLISHED',
    isFeatured: true,
    publishedAt: '2026-12-16T08:00:00+07:00',
    createdAt: '2026-12-16T07:30:00+07:00',
  },
];

const initialPlayers: AdminPlayer[] = [
  {
    id: 'p-1',
    fullName: 'Trần Trung Kiên',
    shirtNumber: 25,
    position: 'GK',
    nationality: 'Việt Nam',
    height: 191,
    weight: 82,
    status: 'ACTIVE',
  },
  {
    id: 'p-2',
    fullName: 'Châu Ngọc Quang',
    shirtNumber: 8,
    position: 'MF',
    nationality: 'Việt Nam',
    height: 173,
    weight: 66,
    status: 'ACTIVE',
  },
  {
    id: 'p-3',
    fullName: 'Trần Minh Vương',
    shirtNumber: 10,
    position: 'MF',
    nationality: 'Việt Nam',
    height: 168,
    weight: 64,
    status: 'ACTIVE',
  },
];

const initialStaff: AdminStaff[] = [
  { id: 's-1', fullName: 'Lê Quang Trãi', role: 'Huấn luyện viên trưởng' },
  { id: 's-2', fullName: 'Vũ Tiến Thành', role: 'Giám đốc Kỹ thuật' },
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
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function setAdminAccessToken(token: string | null) {
  if (token) {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  }
}

export function getAdminAccessToken(): string | null {
  return sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getStoredAdminUser(): AdminUserSession | null {
  try {
    const raw = sessionStorage.getItem(ADMIN_USER_KEY);
    return raw ? (JSON.parse(raw) as AdminUserSession) : null;
  } catch {
    return null;
  }
}

function clearAdminSession() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(ADMIN_USER_KEY);
}

async function tryRefreshAdminToken(): Promise<boolean> {
  const refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      clearAdminSession();
      return false;
    }
    const raw = (await res.json()) as
      | ApiEnvelope<{ accessToken?: string; token?: string; refreshToken?: string; user?: AdminUserSession }>
      | { accessToken?: string; token?: string; refreshToken?: string; user?: AdminUserSession };
    const data = 'data' in raw && raw.data ? raw.data : (raw as { accessToken?: string; token?: string; refreshToken?: string; user?: AdminUserSession });
    const nextToken = data.accessToken ?? data.token;
    if (!nextToken) {
      clearAdminSession();
      return false;
    }
    sessionStorage.setItem(ACCESS_TOKEN_KEY, nextToken);
    if (data.refreshToken) sessionStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
    if (data.user) sessionStorage.setItem(ADMIN_USER_KEY, JSON.stringify(data.user));
    return true;
  } catch {
    return false;
  }
}

async function request<T>(path: string, init?: RequestInit, allowRefresh = true): Promise<T> {
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 401 && allowRefresh && !path.startsWith('/auth/')) {
    const refreshed = await tryRefreshAdminToken();
    if (refreshed) {
      return request<T>(path, init, false);
    }
    clearAdminSession();
    throw new Error('Phiên đăng nhập quản trị đã hết hạn. Vui lòng đăng nhập lại.');
  }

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
      return 'GOAL';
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
  return 'UPCOMING';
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
    round: match.matchday ? `Vòng ${match.matchday}` : (match.round ?? ''),
    date: match.kickoffAt ?? match.date ?? '',
    venue: match.venue ?? '',
    status,
    homeScore: match.homeScore ?? undefined,
    awayScore: match.awayScore ?? undefined,
    minute: match.matchMinute == null ? undefined : String(match.matchMinute),
    lastUpdatedAt: match.liveDataUpdatedAt ?? match.updatedAt ?? undefined,
    resultConfirmedAt: match.resultConfirmedAt ?? null,
    events: (match.events ?? []).map((event) => {
      const eventTeamId = event.teamId ?? event.team?.id;
      return {
        id: event.id,
        type: eventTypeFromApi(event.eventType ?? event.type ?? 'GOAL'),
        minute: event.minute,
        playerId: event.playerId ?? event.player?.id ?? undefined,
        playerName: event.player?.fullName ?? event.description ?? '',
        team: eventTeamId && awayTeamId && eventTeamId === awayTeamId ? 'AWAY' : 'HOME',
      };
    }),
    lineups: (match.lineups ?? []).map((l) => ({
      playerId: l.playerId,
      teamId: l.teamId,
      shirtNumber: l.shirtNumber,
      position: l.position,
      isStarting: l.isStarting,
      formationPosition: l.formationPosition ?? undefined,
      playerName: l.player?.fullName,
    })),
    publishedToFanApp: Boolean(match.publishedToFanApp || match.resultConfirmedAt),
    isSimulation: match.isSimulation === true,
  };
}

function normalizeNews(item: ApiNewsRecord): AdminNews {
  return {
    id: item.id,
    categoryId: item.categoryId,
    categoryName: item.category?.name ?? 'Tin tức',
    title: item.title,
    slug: item.slug,
    summary: item.summary ?? '',
    content: item.content,
    thumbnail: item.thumbnail ?? '',
    authorName: item.author?.fullName ?? 'Admin',
    status: item.status,
    isFeatured: item.isFeatured,
    publishedAt: item.publishedAt ?? null,
    createdAt: item.createdAt,
    sources: item.sources ?? [],
  };
}

function recordActivity(action: string, target: string, before?: string, after?: string) {
  const actor = getStoredAdminUser()?.fullName ?? 'Nguyễn Minh Anh';
  const logs = readLocal(ACTIVITIES_KEY, initialActivities);
  logs.unshift({
    id: `LOG-${Date.now()}`,
    actor,
    timestamp: new Date().toISOString(),
    action,
    target,
    result: 'SUCCESS',
    before,
    after,
  });
  writeLocal(ACTIVITIES_KEY, logs.slice(0, 100));
}

async function resolveTeamId(id: string | undefined, name: string): Promise<string> {
  if (id) return id;
  const teams = await request<AdminTeam[]>('/admin/teams');
  const found = teams.find(
    (item) => item.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase()
  );
  if (!found) throw new Error(`Không tìm thấy đội bóng "${name}" trong hệ thống.`);
  return found.id;
}

async function resolveCompetitionId(id: string | undefined, name: string): Promise<string> {
  if (id) return id;
  const comps = await request<AdminCompetition[]>('/admin/competitions');
  const found = comps.find(
    (item) => item.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase()
  );
  if (!found) throw new Error(`Không tìm thấy giải đấu "${name}" trong hệ thống.`);
  return found.id;
}

export const adminApi = {
  isMockMode: USE_MOCK,

  async login(email: string, password: string): Promise<AdminUserSession> {
    if (USE_MOCK) {
      const user: AdminUserSession = {
        id: 'admin-mock',
        fullName: 'Nguyễn Minh Anh',
        email,
        role: 'ADMIN',
      };
      sessionStorage.setItem(ACCESS_TOKEN_KEY, 'mock-admin-token');
      sessionStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
      return user;
    }

    const res = await request<{
      user: AdminUserSession;
      accessToken?: string;
      token?: string;
      refreshToken?: string;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (res.user.role !== 'ADMIN') {
      throw new Error('Tài khoản này không có quyền quản trị (ADMIN).');
    }

    const token = res.accessToken ?? res.token ?? '';
    sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    if (res.refreshToken) sessionStorage.setItem(REFRESH_TOKEN_KEY, res.refreshToken);
    sessionStorage.setItem(ADMIN_USER_KEY, JSON.stringify(res.user));
    return res.user;
  },

  async logout(): Promise<void> {
    if (!USE_MOCK) {
      const refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);
      try {
        await request('/auth/logout', {
          method: 'POST',
          body: JSON.stringify(refreshToken ? { refreshToken } : {}),
        });
      } catch {
        // Ignore network/expired errors on logout
      }
    }
    clearAdminSession();
  },

  async listTeams(): Promise<AdminTeam[]> {
    if (!USE_MOCK) {
      return request<AdminTeam[]>('/admin/teams');
    }
    return [
      { id: 't-hagl', name: 'Hoàng Anh Gia Lai', shortName: 'HAGL', isPrimaryClub: true },
      { id: 't-nd', name: 'Thép Xanh Nam Định', shortName: 'TXNĐ', isPrimaryClub: false },
      { id: 't-hn', name: 'Hà Nội FC', shortName: 'HNFC', isPrimaryClub: false },
    ];
  },

  async listCompetitions(): Promise<AdminCompetition[]> {
    if (!USE_MOCK) {
      return request<AdminCompetition[]>('/admin/competitions');
    }
    return [{ id: 'c-vl', name: 'LPBank V.League 1', season: '2024/25', currentMatchday: 14 }];
  },

  async listMatches(): Promise<AdminMatch[]> {
    if (!USE_MOCK) {
      const matches = await request<ApiMatch[]>('/admin/matches?page=1&limit=100');
      return matches.map(normalizeMatch);
    }
    return readLocal(MATCHES_KEY, initialMatches);
  },

  async getMatchDetail(matchId: string): Promise<AdminMatch> {
    if (!USE_MOCK) {
      const match = await request<ApiMatch>(`/matches/${matchId}`);
      return normalizeMatch(match);
    }
    const found = readLocal(MATCHES_KEY, initialMatches).find((m) => m.id === matchId);
    if (!found) throw new Error('Không tìm thấy trận đấu.');
    return found;
  },

  async listActivities(): Promise<ActivityLog[]> {
    return readLocal(ACTIVITIES_KEY, initialActivities);
  },

  async saveMatch(match: AdminMatch): Promise<AdminMatch> {
    if (!USE_MOCK) {
      const isNew = match.id.startsWith('new-');
      const [homeTeamId, awayTeamId, competitionId] = await Promise.all([
        resolveTeamId(match.homeTeamId, match.homeTeam),
        resolveTeamId(match.awayTeamId, match.awayTeam),
        resolveCompetitionId(match.competitionId, match.competition),
      ]);

      // Khop CreateMatchDto / UpdateMatchDto (BE bat forbidNonWhitelisted: true)
      const payload: Record<string, unknown> = {
        competitionId,
        homeTeamId,
        awayTeamId,
        matchday: match.round ? Number(match.round.replace(/^vòng\s*/i, '')) : null,
        kickoffAt: match.date,
        venue: match.venue || undefined,
        status: match.status === 'UPCOMING' ? 'SCHEDULED' : match.status,
      };
      if (payload.status === 'FINISHED') {
        payload.homeScore = match.homeScore ?? 0;
        payload.awayScore = match.awayScore ?? 0;
      }

      const saved = await request<ApiMatch>(
        isNew ? '/admin/matches' : `/admin/matches/${match.id}`,
        {
          method: isNew ? 'POST' : 'PATCH',
          body: JSON.stringify(payload),
        }
      );
      recordActivity(
        isNew ? 'Tạo trận đấu' : 'Chỉnh sửa trận đấu',
        `${match.homeTeam} vs ${match.awayTeam}`
      );
      return normalizeMatch(saved);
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

  async deleteMatch(match: AdminMatch): Promise<void> {
    if (!USE_MOCK) {
      await request<void>(`/admin/matches/${match.id}`, { method: 'DELETE' });
      recordActivity('Xóa trận đấu', `${match.homeTeam} vs ${match.awayTeam}`);
      return;
    }
    const matches = readLocal(MATCHES_KEY, initialMatches).filter((item) => item.id !== match.id);
    writeLocal(MATCHES_KEY, matches);
    recordActivity('Xóa trận đấu', `${match.homeTeam} vs ${match.awayTeam}`);
  },

  async saveResult(match: AdminMatch): Promise<AdminMatch> {
    if (!USE_MOCK) {
      const [homeTeamId, awayTeamId, players] = await Promise.all([
        resolveTeamId(match.homeTeamId, match.homeTeam),
        resolveTeamId(match.awayTeamId, match.awayTeam),
        request<AdminPlayer[]>('/admin/players'),
      ]);

      // 1. Cap nhat ty so & trang thai FINISHED qua PATCH /admin/matches/:id
      const updatedMatch = await request<ApiMatch>(`/admin/matches/${match.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'FINISHED',
          homeScore: match.homeScore ?? 0,
          awayScore: match.awayScore ?? 0,
        }),
      });

      // 2. Cap nhat dong thoi gian su kien qua PUT /admin/matches/:id/events
      const apiEvents = match.events.map((event) => {
        const teamId = event.team === 'HOME' ? homeTeamId : awayTeamId;
        const matchedPlayer = players.find(
          (item) =>
            item.teamId === teamId &&
            item.fullName.trim().toLocaleLowerCase() === event.playerName.trim().toLocaleLowerCase()
        );
        return {
          teamId,
          ...(matchedPlayer ? { playerId: matchedPlayer.id } : {}),
          eventType: event.type === 'SUB' ? 'SUBSTITUTION' : event.type,
          minute: event.minute,
          description: matchedPlayer ? undefined : event.playerName,
        };
      });

      const savedEvents = await request<ApiMatch['events']>(
        `/admin/matches/${match.id}/events`,
        {
          method: 'PUT',
          body: JSON.stringify({ events: apiEvents }),
        }
      );

      recordActivity(
        'Cập nhật kết quả',
        `${match.homeTeam} ${match.homeScore ?? 0}-${match.awayScore ?? 0} ${match.awayTeam}`
      );
      return normalizeMatch({
        ...updatedMatch,
        events: savedEvents ?? [],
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

  async publishMatch(match: AdminMatch): Promise<AdminMatch> {
    if (!USE_MOCK) {
      // BE endpoint: PATCH /admin/matches/:id/confirm (set resultConfirmedAt)
      const confirmed = await request<ApiMatch>(`/admin/matches/${match.id}/confirm`, {
        method: 'PATCH',
      });
      recordActivity('Xác nhận & xuất bản kết quả', `${match.homeTeam} vs ${match.awayTeam}`);
      return normalizeMatch({ ...confirmed, publishedToFanApp: true });
    }
    const published = { ...match, publishedToFanApp: true };
    const matches = readLocal(MATCHES_KEY, initialMatches).map((item) =>
      item.id === match.id ? published : item
    );
    writeLocal(MATCHES_KEY, matches);
    recordActivity('Xuất bản kết quả lên Fan App', `${match.homeTeam} vs ${match.awayTeam}`);
    return published;
  },

  async saveMatchLineups(matchId: string, lineups: AdminLineupEntry[]): Promise<void> {
    if (!USE_MOCK) {
      await request(`/admin/matches/${matchId}/lineups`, {
        method: 'PUT',
        body: JSON.stringify({
          lineups: lineups.map((item) => ({
            playerId: item.playerId,
            teamId: item.teamId,
            shirtNumber: item.shirtNumber,
            position: item.position,
            isStarting: item.isStarting,
            ...(item.formationPosition ? { formationPosition: item.formationPosition } : {}),
          })),
        }),
      });
      recordActivity('Cập nhật đội hình trận đấu', `Match #${matchId}`);
    }
  },

  // --- News Management ---
  async listNews(): Promise<AdminNews[]> {
    if (!USE_MOCK) {
      const articles = new Map<string, AdminNews>();
      for (let page = 1; ; page++) {
        const batch = await request<ApiNewsRecord[]>(`/admin/news?page=${page}&limit=100`);
        const previousSize = articles.size;
        for (const item of batch) articles.set(item.id, normalizeNews(item));
        if (batch.length < 100 || articles.size === previousSize) break;
      }
      return [...articles.values()];
    }
    return readLocal(NEWS_KEY, initialNews);
  },

  async listNewsCategories(): Promise<AdminNewsCategory[]> {
    if (!USE_MOCK) {
      return request<AdminNewsCategory[]>('/admin/news/categories');
    }
    return [
      { id: 'cat-1', name: 'Thông báo CLB', slug: 'thong-bao-clb' },
      { id: 'cat-2', name: 'Tin đội bóng', slug: 'tin-doi-bong' },
    ];
  },

  async saveNews(payload: {
    id?: string;
    categoryId: string;
    title: string;
    slug: string;
    summary?: string;
    content: string;
    thumbnail?: string;
  }): Promise<AdminNews> {
    if (!USE_MOCK) {
      const body: Record<string, unknown> = {
        categoryId: payload.categoryId,
        title: payload.title.trim(),
        slug: payload.slug.trim(),
        content: payload.content.trim(),
      };
      if (payload.summary?.trim()) body.summary = payload.summary.trim();
      if (payload.thumbnail?.trim()) body.thumbnail = payload.thumbnail.trim();

      const saved = await request<ApiNewsRecord>(
        payload.id ? `/admin/news/${payload.id}` : '/admin/news',
        {
          method: payload.id ? 'PATCH' : 'POST',
          body: JSON.stringify(body),
        }
      );
      recordActivity(payload.id ? 'Cập nhật bài viết' : 'Tạo bài viết', payload.title);
      return normalizeNews(saved);
    }
    const items = readLocal(NEWS_KEY, initialNews);
    const nextItem: AdminNews = {
      id: payload.id ?? `news-${Date.now()}`,
      categoryId: payload.categoryId,
      categoryName: payload.categoryId === 'cat-1' ? 'Thông báo CLB' : 'Tin đội bóng',
      title: payload.title,
      slug: payload.slug,
      summary: payload.summary,
      content: payload.content,
      thumbnail: payload.thumbnail,
      authorName: 'Nguyễn Minh Anh',
      status: 'DRAFT',
      isFeatured: false,
      createdAt: new Date().toISOString(),
    };
    const next = payload.id
      ? items.map((i) => (i.id === payload.id ? { ...i, ...nextItem } : i))
      : [nextItem, ...items];
    writeLocal(NEWS_KEY, next);
    recordActivity(payload.id ? 'Cập nhật bài viết' : 'Tạo bài viết', payload.title);
    return nextItem;
  },

  async setNewsPublished(news: AdminNews, publish: boolean): Promise<void> {
    if (!USE_MOCK) {
      await request(`/admin/news/${news.id}/${publish ? 'publish' : 'unpublish'}`, {
        method: 'PATCH',
      });
      recordActivity(publish ? 'Xuất bản bài viết' : 'Gỡ bài viết', news.title);
      return;
    }
    const items = readLocal(NEWS_KEY, initialNews).map((i) =>
      i.id === news.id
        ? {
            ...i,
            status: (publish ? 'PUBLISHED' : 'UNPUBLISHED') as AdminNews['status'],
            publishedAt: publish ? new Date().toISOString() : i.publishedAt,
          }
        : i
    );
    writeLocal(NEWS_KEY, items);
    recordActivity(publish ? 'Xuất bản bài viết' : 'Gỡ bài viết', news.title);
  },

  async setNewsFeatured(news: AdminNews, isFeatured: boolean): Promise<void> {
    if (!USE_MOCK) {
      await request(`/admin/news/${news.id}/feature`, {
        method: 'PATCH',
        body: JSON.stringify({ isFeatured }),
      });
      recordActivity('Cập nhật tin nổi bật', news.title);
      return;
    }
    const items = readLocal(NEWS_KEY, initialNews).map((i) =>
      i.id === news.id ? { ...i, isFeatured } : i
    );
    writeLocal(NEWS_KEY, items);
  },

  async deleteNews(news: AdminNews): Promise<void> {
    if (!USE_MOCK) {
      await request(`/admin/news/${news.id}`, { method: 'DELETE' });
      recordActivity('Xóa bài viết', news.title);
      return;
    }
    writeLocal(
      NEWS_KEY,
      readLocal(NEWS_KEY, initialNews).filter((i) => i.id !== news.id)
    );
    recordActivity('Xóa bài viết', news.title);
  },

  // --- Club Players & Staff ---
  async listPlayers(): Promise<AdminPlayer[]> {
    if (!USE_MOCK) {
      return request<AdminPlayer[]>('/admin/club/players');
    }
    return readLocal(PLAYERS_KEY, initialPlayers);
  },

  async savePlayer(payload: Omit<AdminPlayer, 'id'> & { id?: string }): Promise<AdminPlayer> {
    if (!USE_MOCK) {
      const body: Record<string, unknown> = {
        fullName: payload.fullName.trim(),
        shirtNumber: Number(payload.shirtNumber),
        position: payload.position,
        status: payload.status,
      };
      if (payload.nationality?.trim()) body.nationality = payload.nationality.trim();
      if (payload.dateOfBirth?.trim()) body.dateOfBirth = payload.dateOfBirth.trim();
      if (payload.height != null && !Number.isNaN(Number(payload.height)))
        body.height = Number(payload.height);
      if (payload.weight != null && !Number.isNaN(Number(payload.weight)))
        body.weight = Number(payload.weight);
      if (payload.avatar?.trim()) body.avatar = payload.avatar.trim();

      const saved = await request<AdminPlayer>(
        payload.id ? `/admin/club/players/${payload.id}` : '/admin/club/players',
        {
          method: payload.id ? 'PATCH' : 'POST',
          body: JSON.stringify(body),
        }
      );
      recordActivity(payload.id ? 'Cập nhật cầu thủ' : 'Thêm cầu thủ', payload.fullName);
      return saved;
    }
    const items = readLocal(PLAYERS_KEY, initialPlayers);
    const saved: AdminPlayer = { ...payload, id: payload.id ?? `p-${Date.now()}` };
    const next = payload.id
      ? items.map((i) => (i.id === payload.id ? saved : i))
      : [...items, saved];
    writeLocal(PLAYERS_KEY, next);
    recordActivity(payload.id ? 'Cập nhật cầu thủ' : 'Thêm cầu thủ', payload.fullName);
    return saved;
  },

  async deletePlayer(player: AdminPlayer): Promise<void> {
    if (!USE_MOCK) {
      await request(`/admin/players/${player.id}`, { method: 'DELETE' });
      recordActivity('Xóa cầu thủ', player.fullName);
      return;
    }
    writeLocal(
      PLAYERS_KEY,
      readLocal(PLAYERS_KEY, initialPlayers).filter((i) => i.id !== player.id)
    );
    recordActivity('Xóa cầu thủ', player.fullName);
  },

  async listStaff(): Promise<AdminStaff[]> {
    if (!USE_MOCK) {
      return request<AdminStaff[]>('/admin/club/staff');
    }
    return readLocal(STAFF_KEY, initialStaff);
  },

  async saveStaff(payload: Omit<AdminStaff, 'id'> & { id?: string }): Promise<AdminStaff> {
    if (!USE_MOCK) {
      const body: Record<string, unknown> = {
        fullName: payload.fullName.trim(),
        role: payload.role.trim(),
      };
      if (payload.avatar?.trim()) body.avatar = payload.avatar.trim();

      const saved = await request<AdminStaff>(
        payload.id ? `/admin/club/staff/${payload.id}` : '/admin/club/staff',
        {
          method: payload.id ? 'PATCH' : 'POST',
          body: JSON.stringify(body),
        }
      );
      recordActivity(payload.id ? 'Cập nhật BHL' : 'Thêm BHL', payload.fullName);
      return saved;
    }
    const items = readLocal(STAFF_KEY, initialStaff);
    const saved: AdminStaff = { ...payload, id: payload.id ?? `s-${Date.now()}` };
    const next = payload.id
      ? items.map((i) => (i.id === payload.id ? saved : i))
      : [...items, saved];
    writeLocal(STAFF_KEY, next);
    recordActivity(payload.id ? 'Cập nhật BHL' : 'Thêm BHL', payload.fullName);
    return saved;
  },

  async deleteStaff(staff: AdminStaff): Promise<void> {
    if (!USE_MOCK) {
      await request(`/admin/club/staff/${staff.id}`, { method: 'DELETE' });
      recordActivity('Xóa thành viên BHL', staff.fullName);
      return;
    }
    writeLocal(
      STAFF_KEY,
      readLocal(STAFF_KEY, initialStaff).filter((i) => i.id !== staff.id)
    );
    recordActivity('Xóa thành viên BHL', staff.fullName);
  },

  // --- Store Products & Orders ---
  async listProductCategories(): Promise<AdminProductCategory[]> {
    if (!USE_MOCK) {
      return request<AdminProductCategory[]>('/admin/products/categories');
    }
    return [
      { id: 'pcat-1', name: 'Áo đấu chính thức', slug: 'ao-dau' },
      { id: 'pcat-2', name: 'Trang phục tập luyện', slug: 'tap-luyen' },
      { id: 'pcat-3', name: 'Phụ kiện cổ động', slug: 'phu-kien' },
    ];
  },

  async listProducts(): Promise<AdminProduct[]> {
    if (!USE_MOCK) {
      const rows = await request<
        Array<{
          id: string;
          categoryId: string;
          name: string;
          slug: string;
          description?: string | null;
          basePrice: number | string;
          thumbnail?: string | null;
          status: AdminProduct['status'];
          isFeatured: boolean;
          category?: { name: string };
          variants?: Array<{
            id: string;
            sku: string;
            size?: string | null;
            color?: string | null;
            price: number | string;
            stock: number;
          }>;
        }>
      >('/admin/products');
      return rows.map((p) => ({
        id: p.id,
        categoryId: p.categoryId,
        categoryName: p.category?.name ?? 'Sản phẩm',
        name: p.name,
        slug: p.slug,
        description: p.description ?? '',
        basePrice: Number(p.basePrice),
        thumbnail: p.thumbnail ?? '',
        status: p.status,
        isFeatured: p.isFeatured,
        variants: (p.variants ?? []).map((v) => ({
          id: v.id,
          sku: v.sku,
          size: v.size ?? undefined,
          color: v.color ?? undefined,
          price: Number(v.price),
          stock: Number(v.stock),
        })),
      }));
    }
    return [];
  },

  async saveProduct(payload: {
    id?: string;
    categoryId: string;
    name: string;
    slug: string;
    description?: string;
    basePrice: number;
    thumbnail?: string;
    status: AdminProduct['status'];
    isFeatured: boolean;
    variants: AdminProductVariant[];
  }): Promise<void> {
    if (!USE_MOCK) {
      const body: Record<string, unknown> = {
        categoryId: payload.categoryId,
        name: payload.name.trim(),
        slug: payload.slug.trim(),
        basePrice: Number(payload.basePrice),
        status: payload.status,
        isFeatured: payload.isFeatured,
        variants: payload.variants.map((v) => ({
          sku: v.sku.trim(),
          size: v.size?.trim() || undefined,
          price: Number(v.price),
          stock: Number(v.stock),
        })),
      };
      if (payload.description?.trim()) body.description = payload.description.trim();
      if (payload.thumbnail?.trim()) {
        body.thumbnail = payload.thumbnail.trim();
        body.images = [payload.thumbnail.trim()];
      }
      await request(payload.id ? `/admin/products/${payload.id}` : '/admin/products', {
        method: payload.id ? 'PATCH' : 'POST',
        body: JSON.stringify(body),
      });
      recordActivity(payload.id ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm', payload.name);
    }
  },

  async deleteProduct(product: AdminProduct): Promise<void> {
    if (!USE_MOCK) {
      await request(`/admin/products/${product.id}`, { method: 'DELETE' });
      recordActivity('Xóa sản phẩm', product.name);
    }
  },

  async listOrders(): Promise<AdminOrder[]> {
    if (!USE_MOCK) {
      const rows = await request<
        Array<{
          id: string;
          orderCode: string;
          recipientName: string;
          phone: string;
          shippingAddress: string;
          totalAmount: number | string;
          status: AdminOrder['status'];
          createdAt: string;
          items?: unknown[];
        }>
      >('/admin/orders');
      return rows.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        recipientName: o.recipientName,
        phone: o.phone,
        shippingAddress: o.shippingAddress,
        totalAmount: Number(o.totalAmount),
        status: o.status,
        createdAt: o.createdAt,
        itemsCount: o.items?.length ?? 0,
      }));
    }
    return [];
  },

  async updateOrderStatus(order: AdminOrder, status: AdminOrder['status']): Promise<void> {
    if (!USE_MOCK) {
      await request(`/admin/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      recordActivity('Cập nhật đơn hàng', `${order.orderCode} → ${status}`);
    }
  },
};
