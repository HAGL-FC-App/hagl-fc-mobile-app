import { useQuery } from '@tanstack/react-query';
import { playerService } from '../services/playerService';

export function usePlayers() {
  return useQuery({
    queryKey: ['players'],
    queryFn: playerService.getPlayers,
  });
}

export function usePlayerDetail(playerId: string) {
  return useQuery({
    queryKey: ['players', playerId],
    queryFn: () => playerService.getPlayerById(playerId),
    enabled: Boolean(playerId),
  });
}

export function useStaff() {
  return useQuery({
    queryKey: ['staff'],
    queryFn: playerService.getStaff,
  });
}
