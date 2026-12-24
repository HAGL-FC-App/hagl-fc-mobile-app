import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCartStore } from './cartStore';
import { User } from '../types/models';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  followedPlayerIds: string[];
  votedMvpPlayerIds: string[];
  setSession: (user: User, token: string, refreshToken?: string | null) => void;
  updateTokens: (token: string, refreshToken?: string | null) => void;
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
      refreshToken: null,
      followedPlayerIds: [],
      votedMvpPlayerIds: [],
      setSession: (user, token, refreshToken = null) =>
        set({ user, token, refreshToken }),
      updateTokens: (token, refreshToken) =>
        set((state) => ({
          token,
          refreshToken: refreshToken !== undefined ? refreshToken : state.refreshToken,
        })),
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
      logout: () => {
        useCartStore.setState(useCartStore.getInitialState());
        set({ user: null, token: null, refreshToken: null, followedPlayerIds: [], votedMvpPlayerIds: [] });
      },
    }),
    {
      name: 'hagl-mobile-auth',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
