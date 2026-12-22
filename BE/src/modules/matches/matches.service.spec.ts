import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MatchesService } from './matches.service.js';

describe('MatchesService', () => {
  it('filters matches and includes public team and competition data', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = {
      team: { findFirst: vi.fn().mockResolvedValue({ id: 'hagl-team' }) },
      match: { findMany },
    } as unknown as PrismaService;
    const service = new MatchesService(prisma);

    await service.list({
      page: '2',
      limit: '5',
      competitionId: 'competition-1',
      status: 'FINISHED',
      from: '2026-01-01T00:00:00.000Z',
      to: '2026-01-31T23:59:59.999Z',
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [{ homeTeamId: 'hagl-team' }, { awayTeamId: 'hagl-team' }],
          competitionId: 'competition-1',
          status: 'FINISHED',
          kickoffAt: {
            gte: new Date('2026-01-01T00:00:00.000Z'),
            lte: new Date('2026-01-31T23:59:59.999Z'),
          },
        },
        skip: 5,
        take: 5,
        include: expect.objectContaining({
          homeTeam: expect.any(Object),
          awayTeam: expect.any(Object),
          competition: expect.any(Object),
        }),
      }),
    );
  });

  it('rejects invalid filters', async () => {
    const prisma = {
      team: { findFirst: vi.fn().mockResolvedValue({ id: 'hagl-team' }) },
      match: { findMany: vi.fn() },
    } as unknown as PrismaService;
    const service = new MatchesService(prisma);

    await expect(service.list({ status: 'UNKNOWN' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.list({ from: '2026-02-01', to: '2026-01-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns match detail with events and lineups or reports not found', async () => {
    const match = { id: 'match-1', events: [], lineups: [] };
    const findUnique = vi
      .fn()
      .mockResolvedValueOnce(match)
      .mockResolvedValueOnce(null);
    const prisma = {
      team: { findFirst: vi.fn().mockResolvedValue({ id: 'hagl-team' }) },
      match: { findUnique },
    } as unknown as PrismaService;
    const service = new MatchesService(prisma);

    await expect(service.findById('match-1')).resolves.toBe(match);
    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'match-1',
          OR: [{ homeTeamId: 'hagl-team' }, { awayTeamId: 'hagl-team' }],
        },
        include: expect.objectContaining({
          events: expect.any(Object),
          lineups: expect.any(Object),
        }),
      }),
    );
    await expect(service.findById('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('requires a configured primary club before exposing matches', async () => {
    const prisma = {
      team: { findFirst: vi.fn().mockResolvedValue(null) },
      match: { findMany: vi.fn() },
    } as unknown as PrismaService;
    const service = new MatchesService(prisma);

    await expect(service.list({})).rejects.toThrow(
      'The primary club team has not been configured.',
    );
  });

  it('uses the latest confirmed finished HAGL fixture for home data', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'latest-match' });
    const prisma = {
      team: { findFirst: vi.fn().mockResolvedValue({ id: 'hagl-team' }) },
      match: { findFirst },
    } as unknown as PrismaService;
    const service = new MatchesService(prisma);

    await expect(service.getLatestForPrimaryClub()).resolves.toEqual({
      id: 'latest-match',
    });
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [{ homeTeamId: 'hagl-team' }, { awayTeamId: 'hagl-team' }],
          status: 'FINISHED',
          resultConfirmedAt: { not: null },
        },
      }),
    );
  });

  it('resets result confirmation whenever an admin edits the score', async () => {
    const existing = {
      id: 'match-1',
      homeTeamId: 'hagl-team',
      awayTeamId: 'rival-team',
      homeScore: 1,
      awayScore: 0,
    };
    const update = vi
      .fn()
      .mockResolvedValue({ ...existing, resultConfirmedAt: null });
    const prisma = {
      match: {
        findUnique: vi.fn().mockResolvedValue(existing),
        update,
      },
    } as unknown as PrismaService;
    const service = new MatchesService(prisma);

    await service.update('match-1', { homeScore: 2 });

    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'match-1' },
        data: { homeScore: 2, resultConfirmedAt: null },
      }),
    );
  });

  it('replaces a match lineup only with players belonging to participating teams', async () => {
    const match = {
      id: 'match-1',
      homeTeamId: 'hagl-team',
      awayTeamId: 'rival-team',
    };
    const lineup = {
      playerId: 'hagl-player',
      teamId: 'hagl-team',
      shirtNumber: 9,
      position: 'FW',
      isStarting: true,
    };
    const transaction = {
      matchLineup: {
        deleteMany: vi.fn(),
        createMany: vi.fn(),
      },
      match: { update: vi.fn() },
    };
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = {
      match: { findUnique: vi.fn().mockResolvedValue(match) },
      player: {
        findMany: vi
          .fn()
          .mockResolvedValue([{ id: 'hagl-player', teamId: 'hagl-team' }]),
      },
      matchLineup: { findMany },
      $transaction: vi.fn((callback) => callback(transaction)),
    } as unknown as PrismaService;
    const service = new MatchesService(prisma);

    await service.replaceLineups('match-1', [lineup]);

    expect(transaction.matchLineup.createMany).toHaveBeenCalledWith({
      data: [{ ...lineup, matchId: 'match-1', formationPosition: null }],
    });
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { matchId: 'match-1' } }),
    );
  });

  it('rejects lineup entries for teams not in the match', async () => {
    const prisma = {
      match: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'match-1',
          homeTeamId: 'hagl-team',
          awayTeamId: 'rival-team',
        }),
      },
      player: { findMany: vi.fn() },
      $transaction: vi.fn(),
    } as unknown as PrismaService;
    const service = new MatchesService(prisma);

    await expect(
      service.replaceLineups('match-1', [
        {
          playerId: 'third-team-player',
          teamId: 'third-team',
          shirtNumber: 9,
          position: 'FW',
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates an event only for one of the teams in the match', async () => {
    const create = vi.fn();
    const prisma = {
      match: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'match-1',
          homeTeamId: 'hagl-team',
          awayTeamId: 'rival-team',
        }),
      },
      player: { findMany: vi.fn() },
      matchEvent: { create },
    } as unknown as PrismaService;
    const service = new MatchesService(prisma);

    await expect(
      service.createEvent('match-1', {
        teamId: 'third-team',
        eventType: 'GOAL',
        minute: 20,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('removes only an event belonging to the requested match', async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 0 });
    const prisma = {
      match: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'match-1',
          homeTeamId: 'hagl-team',
          awayTeamId: 'rival-team',
        }),
      },
      matchEvent: { deleteMany },
    } as unknown as PrismaService;
    const service = new MatchesService(prisma);

    await expect(service.removeEvent('match-1', 'event-2')).rejects.toThrow(
      'Match event not found.',
    );
    expect(deleteMany).toHaveBeenCalledWith({
      where: { id: 'event-2', matchId: 'match-1' },
    });
  });
});
