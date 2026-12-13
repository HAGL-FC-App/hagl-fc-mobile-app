import { AppNotification } from '../types/models';
import { API_CONFIG, apiRequest } from './apiClient';
import { MOCK_NOTIFICATIONS } from './mockDatabase';

export const notificationService = {
  async getNotifications(): Promise<AppNotification[]> {
    if (!API_CONFIG.useMock) {
      return apiRequest<AppNotification[]>('/notifications');
    }
    return MOCK_NOTIFICATIONS;
  },
};
