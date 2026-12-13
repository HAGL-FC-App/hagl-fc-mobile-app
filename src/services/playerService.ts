import { Player } from '../types/models';
import { API_CONFIG, apiRequest } from './apiClient';
import { MOCK_PLAYERS } from './mockDatabase';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const playerService = {
  async getPlayers(): Promise<Player[]> {
    if (!API_CONFIG.useMock) {
      return apiRequest<Player[]>('/players');
    }
    await delay(350);
    return MOCK_PLAYERS;
  },

  async getPlayerById(id: string): Promise<Player | undefined> {
    if (!API_CONFIG.useMock) {
      return apiRequest<Player>(`/players/${id}`);
    }
    await delay(200);
    return MOCK_PLAYERS.find((p) => p.id === id);
  },
};
