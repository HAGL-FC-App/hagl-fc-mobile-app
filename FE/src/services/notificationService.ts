import * as Notifications from 'expo-notifications';
import { Match, AppNotification } from '../types/models';
import { API_CONFIG } from './apiClient';
import { matchService } from './matchService';
import { MOCK_NOTIFICATIONS } from './mockDatabase';

export async function scheduleMatchReminder(match: Match): Promise<void> {
  const permissions = await Notifications.getPermissionsAsync();
  const requested = permissions.granted
    ? permissions
    : await Notifications.requestPermissionsAsync();
  if (!requested.granted) {
    throw new Error('Bạn chưa cấp quyền thông báo. Hãy bật quyền trong cài đặt thiết bị.');
  }

  const matchTime = new Date(match.date).getTime();
  if (!Number.isFinite(matchTime) || matchTime <= Date.now()) {
    throw new Error('Thời gian trận đấu không hợp lệ để đặt nhắc nhở.');
  }

  await cancelMatchReminder(match.id);
  const reminderTime = Math.max(Date.now() + 5_000, matchTime - 60 * 60 * 1000);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Trận đấu sắp diễn ra',
      body: `${match.homeTeam} vs ${match.awayTeam} sẽ bắt đầu lúc ${new Date(
        match.date
      ).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}.`,
      data: { matchId: match.id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(reminderTime),
    },
  });
}

export async function cancelMatchReminder(matchId: string): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const reminders = scheduled.filter(
    (notification) => notification.content.data?.matchId === matchId
  );
  await Promise.all(
    reminders.map((notification) =>
      Notifications.cancelScheduledNotificationAsync(notification.identifier)
    )
  );
}

export const notificationService = {
  async getNotifications(): Promise<AppNotification[]> {
    if (!API_CONFIG.useMock) {
      const news = await matchService.getNews();
      return news.map(item => ({
        id: item.id, title: item.title, body: item.summary || item.content,
        createdAt: item.publishedAt, read: false,
      }));
    }
    return MOCK_NOTIFICATIONS;
  },
};
