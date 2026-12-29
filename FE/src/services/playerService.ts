import { Player, PlayerPosition, StaffMember } from '../types/models';
import { API_CONFIG, ApiError, apiRequest } from './apiClient';
import { MOCK_PLAYERS } from './mockDatabase';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const POSITION_LABELS: Record<PlayerPosition, string> = {
  GK: 'Thủ môn',
  DF: 'Hậu vệ',
  MF: 'Tiền vệ',
  FW: 'Tiền đạo',
};

interface ApiPlayer {
  id: string;
  fullName?: string;
  name?: string;
  shirtNumber: number;
  position: PlayerPosition;
  dateOfBirth?: string | null;
  nationality?: string | null;
  height?: number | string | null;
  weight?: number | string | null;
  avatar?: string | null;
  biography?: string | null;
  status?: Player['status'];
}

interface ApiStaff {
  id: string;
  fullName: string;
  role: string;
  avatar?: string | null;
  biography?: string | null;
}

const MOCK_STAFF: StaffMember[] = [
  {
    id: 'st-1',
    fullName: 'Lê Quang Trãi',
    role: 'Huấn luyện viên trưởng',
    biography: 'HLV trưởng CLB Hoàng Anh Gia Lai tại LPBank V.League 1.',
  },
  {
    id: 'st-2',
    fullName: 'Vũ Tiến Thành',
    role: 'Giám đốc Kỹ thuật',
    biography: 'Giám đốc Kỹ thuật phụ trách định hướng chuyên môn và Học viện HAGL.',
  },
];

function formatDob(value?: string | null): string {
  if (!value?.trim()) return 'Đang cập nhật';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Đang cập nhật';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getFullYear()}`;
}

function normalizePlayer(raw: ApiPlayer): Player {
  const position = raw.position ?? 'MF';
  return {
    id: raw.id,
    name: raw.fullName ?? raw.name ?? 'Cầu thủ HAGL',
    shirtNumber: raw.shirtNumber,
    position,
    positionLabel: POSITION_LABELS[position] ?? position,
    nationality: raw.nationality?.trim() || 'Đang cập nhật',
    dateOfBirth: formatDob(raw.dateOfBirth),
    height:
      raw.height != null
        ? typeof raw.height === 'number'
          ? `${raw.height} cm`
          : raw.height
        : undefined,
    weight:
      raw.weight != null
        ? typeof raw.weight === 'number'
          ? `${raw.weight} kg`
          : raw.weight
        : undefined,
    avatar: raw.avatar?.trim() || '',
    biography: raw.biography ?? '',
    status: raw.status ?? 'ACTIVE',
  };
}

function normalizeStaff(raw: ApiStaff): StaffMember {
  return {
    id: raw.id,
    fullName: raw.fullName,
    role: raw.role,
    avatar: raw.avatar ?? undefined,
    biography: raw.biography ?? undefined,
  };
}

export const playerService = {
  async getPlayers(): Promise<Player[]> {
    if (!API_CONFIG.useMock) {
      const players = await apiRequest<ApiPlayer[]>('/club/players?page=1&limit=100');
      return (players ?? []).map(normalizePlayer);
    }
    await delay(350);
    return MOCK_PLAYERS;
  },

  async getPlayerById(id: string): Promise<Player | undefined> {
    if (!API_CONFIG.useMock) {
      try {
        const player = await apiRequest<ApiPlayer>(`/club/players/${id}`);
        return normalizePlayer(player);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          const fallback = await apiRequest<ApiPlayer>(`/players/${id}`);
          return normalizePlayer(fallback);
        }
        throw error;
      }
    }
    await delay(200);
    return MOCK_PLAYERS.find((p) => p.id === id);
  },

  async getStaff(): Promise<StaffMember[]> {
    if (!API_CONFIG.useMock) {
      const staff = await apiRequest<ApiStaff[]>('/club/staff');
      return (staff ?? []).map(normalizeStaff);
    }
    await delay(250);
    return MOCK_STAFF;
  },
};
