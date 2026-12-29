import { useQuery } from '@tanstack/react-query';
import { matchService } from '../services/matchService';

export function useLeagueSeason() {
  const { data } = useQuery({
    queryKey: ['competitions'],
    queryFn: matchService.getCompetitions,
    staleTime: 5 * 60 * 1000,
  });
  // The public endpoint returns seasons in descending order.
  return data?.find(({ name }) => /v[.\s-]*league\s*1\b/i.test(name))?.season;
}
