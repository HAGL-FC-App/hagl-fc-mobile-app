import { useQuery } from '@tanstack/react-query';
import { matchService } from '../services/matchService';

export function useHome() {
  return useQuery({
    queryKey: ['home'],
    queryFn: matchService.getHome,
  });
}

export function useMatches() {
  return useQuery({
    queryKey: ['matches'],
    queryFn: matchService.getMatches,
  });
}

export function useMatchDetail(matchId: string) {
  return useQuery({
    queryKey: ['matches', matchId],
    queryFn: () => matchService.getMatchById(matchId),
    enabled: Boolean(matchId),
  });
}

export function useStories() {
  return useQuery({
    queryKey: ['stories'],
    queryFn: matchService.getStories,
  });
}

export function useNews() {
  return useQuery({
    queryKey: ['news'],
    queryFn: matchService.getNews,
  });
}
