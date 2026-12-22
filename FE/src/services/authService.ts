import { User } from '../types/models';
import { apiRequest } from './apiClient';

interface ApiAuthUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  avatar?: string | null;
  role?: 'USER' | 'ADMIN';
  createdAt?: string;
  membershipLevel?: User['membershipLevel'];
  membershipCode?: string;
  points?: number;
  notificationSettings?: User['notificationSettings'];
}

interface ApiSessionResponse {
  user: ApiAuthUser;
  token?: string;
  accessToken?: string;
  refreshToken?: string;
  tokenType?: 'Bearer';
  expiresIn?: number;
}

export interface AuthSession {
  user: User;
  token: string;
  refreshToken?: string;
}

function buildMembershipCode(id: string): string {
  const suffix = id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase() || '000001';
  return `HAGL-${suffix}`;
}

export function normalizeUser(raw: ApiAuthUser, fallback?: Partial<User>): User {
  return {
    id: raw.id,
    fullName: raw.fullName,
    email: raw.email,
    phone: raw.phone ?? fallback?.phone ?? '',
    avatar: raw.avatar ?? fallback?.avatar,
    role: raw.role ?? fallback?.role ?? 'USER',
    membershipLevel: raw.membershipLevel ?? fallback?.membershipLevel ?? 'STANDARD',
    membershipCode: raw.membershipCode ?? fallback?.membershipCode ?? buildMembershipCode(raw.id),
    points: raw.points ?? fallback?.points ?? 0,
    notificationSettings: raw.notificationSettings ??
      fallback?.notificationSettings ?? {
        news: true,
        matches: true,
        clubActivities: false,
      },
  };
}

function normalizeSession(res: ApiSessionResponse): AuthSession {
  const token = res.accessToken ?? res.token ?? '';
  return {
    user: normalizeUser(res.user),
    token,
    refreshToken: res.refreshToken,
  };
}

export const authService = {
  async login(email: string, password: string): Promise<AuthSession> {
    const res = await apiRequest<ApiSessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return normalizeSession(res);
  },

  async register(payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }): Promise<AuthSession> {
    const body: Record<string, string> = {
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      password: payload.password,
    };
    if (payload.phone?.trim()) {
      body.phone = payload.phone.trim();
    }
    const res = await apiRequest<ApiSessionResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return normalizeSession(res);
  },

  async logout(refreshToken?: string | null): Promise<void> {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
    } catch {
      // Luon cho phep dang xuat phia client ngay ca khi token da het han
    }
  },

  async updateProfile(
    payload: Pick<User, 'fullName' | 'email' | 'phone'>,
    currentUser?: User | null
  ): Promise<User> {
    const res = await apiRequest<ApiAuthUser>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return normalizeUser(res, currentUser ?? undefined);
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiRequest('/auth/change-password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async forgotPassword(email: string): Promise<void> {
    await apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  },
};
