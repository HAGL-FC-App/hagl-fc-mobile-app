import { User } from '../types/models';
import { API_CONFIG, apiRequest } from './apiClient';
import { MOCK_USER } from './mockDatabase';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const authService = {
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    if (!API_CONFIG.useMock) {
      return apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    }
    await delay(500);
    return {
      user: { ...MOCK_USER, email },
      token: 'hagl-mobile-jwt-token',
    };
  },

  async updateProfile(payload: Pick<User, 'fullName' | 'email' | 'phone'>): Promise<User> {
    if (!API_CONFIG.useMock) {
      return apiRequest('/users/me', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    await delay(500);
    return { ...MOCK_USER, ...payload };
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    if (!API_CONFIG.useMock) {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      return;
    }
    await delay(500);
  },
};
