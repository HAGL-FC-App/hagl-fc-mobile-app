import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CompetitionsService } from './competitions.service.js';

describe('CompetitionsService', () => {
  it('calculates standings from finished matches and includes scheduled teams', async () => {
    const competition = {
      id: 'competition-1',
      name: 'League',
      season: '2026',
      logo: null,
      currentMatchday: 3,
      matches: [
        {
          homeTeamId: 'team-a',
          awayTeamId: 'team-b',
          homeScore: 2,
          awayScore: 0,
          status: 'FINISHED',
          resultConfirmedAt: new Date('2026-01-02T00:00:00.000Z'),
          updatedAt: new Date('2026-01-02T00:00:00.000Z'),
          homeTeam: {
            id: 'team-a',
            name: 'Alpha',
            shortName: 'A',
            logo: null,
            isPrimaryClub: true,
          },
          awayTeam: {
            id: 'team-b',
            name: 'Beta',
            shortName: 'B',
            logo: null,
            isPrimaryClub: false,
          },
        },
        {
          homeTeamId: 'team-b',
          awayTeamId: 'team-a',
          homeScore: 1,
          awayScore: 1,
          status: 'FINISHED',
          resultConfirmedAt: new Date('2026-01-03T00:00:00.000Z'),
          updatedAt: new Date('2026-01-03T00:00:00.000Z'),
          homeTeam: {
            id: 'team-b',
            name: 'Beta',
            shortName: 'B',
            logo: null,
            isPrimaryClub: false,
          },
          awayTeam: {
            id: 'team-a',
            name: 'Alpha',
            shortName: 'A',
            logo: null,
            isPrimaryClub: true,
          },
        },
        {
          homeTeamId: 'team-a',
          awayTeamId: 'team-c',
          homeScore: 0,
          awayScore: 0,
          status: 'SCHEDULED',
          resultConfirmedAt: null,
          updatedAt: new Date('2026-01-04T00:00:00.000Z'),
          homeTeam: {
            id: 'team-a',
            name: 'Alpha',
            shortName: 'A',
            logo: null,
            isPrimaryClub: true,
          },
          awayTeam: {
            id: 'team-c',
            name: 'Gamma',
            shortName: 'C',
            logo: null,
            isPrimaryClub: false,
          },
        },
        {
          homeTeamId: 'team-b',
          awayTeamId: 'team-c',
          homeScore: 4,
          awayScore: 0,
          status: 'FINISHED',
          resultConfirmedAt: null,
          updatedAt: new Date('2026-01-05T00:00:00.000Z'),
          homeTeam: {
            id: 'team-b',
            name: 'Beta',
            shortName: 'B',
            logo: null,
            isPrimaryClub: false,
          },
          awayTeam: {
            id: 'team-c',
            name: 'Gamma',
            shortName: 'C',
            logo: null,
            isPrimaryClub: false,
          },
        },
      ],
    };
    const findUnique = vi.fn().mockResolvedValue(competition);
    const prisma = {
      competition: { findUnique },
      team: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'team-a',
          name: 'Alpha',
          shortName: 'A',
          logo: null,
          isPrimaryClub: true,
        }),
      },
    } as unknown as PrismaService;
    const service = new CompetitionsService(prisma);

    const result = await service.getStandings('competition-1');

    expect(result.standings).toEqual([
      {
        rank: 1,
        id: 'team-a',
        name: 'Alpha',
        shortName: 'A',
        logo: null,
        isPrimaryClub: true,
        played: 2,
        wins: 1,
        draws: 1,
        losses: 0,
        goalsFor: 3,
        goalsAgainst: 1,
        points: 4,
        goalDifference: 2,
      },
      {
        rank: 2,
        id: 'team-b',
        name: 'Beta',
        shortName: 'B',
        logo: null,
        isPrimaryClub: false,
        played: 2,
        wins: 0,
        draws: 1,
        losses: 1,
        goalsFor: 1,
        goalsAgainst: 3,
        points: 1,
        goalDifference: -2,
      },
      {
        rank: 3,
        id: 'team-c',
        name: 'Gamma',
        shortName: 'C',
        logo: null,
        isPrimaryClub: false,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
        goalDifference: 0,
      },
    ]);
  });

  it('reports a missing competition', async () => {
    const prisma = {
      competition: { findUnique: vi.fn().mockResolvedValue(null) },
      team: { findFirst: vi.fn() },
    } as unknown as PrismaService;
    const service = new CompetitionsService(prisma);

    await expect(service.getStandings('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('lists every match in an existing public competition', async () => {
    const matches = [{ id: 'match-1' }];
    const findUnique = vi.fn().mockResolvedValue({ id: 'competition-1' });
    const findMany = vi.fn().mockResolvedValue(matches);
    const prisma = {
      competition: { findUnique },
      match: { findMany },
    } as unknown as PrismaService;
    const service = new CompetitionsService(prisma);

    await expect(service.listCompetitionMatches('competition-1')).resolves.toBe(
      matches,
    );
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { competitionId: 'competition-1' } }),
    );
  });
});
