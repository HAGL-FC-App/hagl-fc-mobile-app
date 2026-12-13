import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ToastData {
  id: string;
  type: 'SUCCESS' | 'ERROR' | 'INFO';
  message: string;
}

interface NotificationState {
  toast: ToastData | null;
  remindedMatchIds: string[];
  showToast: (message: string, type?: 'SUCCESS' | 'ERROR' | 'INFO') => void;
  hideToast: () => void;
  toggleMatchReminder: (matchId: string) => void;
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      toast: null,
      remindedMatchIds: [],
      showToast: (message, type = 'SUCCESS') =>
        set({ toast: { id: String(Date.now()), message, type } }),
      hideToast: () => set({ toast: null }),
      toggleMatchReminder: (matchId) =>
        set((state) => ({
          remindedMatchIds: state.remindedMatchIds.includes(matchId)
            ? state.remindedMatchIds.filter((id) => id !== matchId)
            : [...state.remindedMatchIds, matchId],
        })),
    }),
    {
      name: 'hagl-mobile-notifications',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ remindedMatchIds: state.remindedMatchIds }),
    }
  )
);
