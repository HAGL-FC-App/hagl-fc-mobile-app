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
});
