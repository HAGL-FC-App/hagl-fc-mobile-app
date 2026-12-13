import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types/models';

interface AuthState {
  user: User | null;
  token: string | null;
  followedPlayerIds: string[];
  votedMvpPlayerIds: string[];
  setSession: (user: User, token: string) => void;
  updateUser: (partial: Partial<User>) => void;
  toggleFollowPlayer: (playerId: string) => void;
  voteMvpPlayer: (playerId: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      followedPlayerIds: [],
      votedMvpPlayerIds: [],
      setSession: (user, token) => set({ user, token }),
      updateUser: (partial) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...partial } : null,
        })),
      toggleFollowPlayer: (playerId) =>
        set((state) => ({
          followedPlayerIds: state.followedPlayerIds.includes(playerId)
            ? state.followedPlayerIds.filter((id) => id !== playerId)
            : [...state.followedPlayerIds, playerId],
        })),
      voteMvpPlayer: (playerId) =>
        set((state) => ({
          votedMvpPlayerIds: state.votedMvpPlayerIds.includes(playerId)
            ? state.votedMvpPlayerIds
            : [...state.votedMvpPlayerIds, playerId],
        })),
      logout: () => set({ user: null, token: null }),
    }),
    {
      name: 'hagl-mobile-auth',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
