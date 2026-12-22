import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ClubService } from './club.service.js';

describe('ClubService', () => {
  it('lists only primary-club players and hides retired players by default', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = {
      team: { findFirst: vi.fn().mockResolvedValue({ id: 'hagl-team' }) },
      player: { findMany },
    } as unknown as PrismaService;
    const service = new ClubService(prisma);

    await service.listPlayers({
      page: '2',
      limit: '10',
      position: 'FW',
      search: 'Minh',
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          teamId: 'hagl-team',
          status: { not: 'RETIRED' },
          position: 'FW',
          fullName: { contains: 'Minh', mode: 'insensitive' },
        },
        skip: 10,
        take: 10,
      }),
    );
  });

  it('rejects duplicate shirt numbers before creating a player', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'existing-player' });
    const create = vi.fn();
    const prisma = {
      team: { findFirst: vi.fn().mockResolvedValue({ id: 'hagl-team' }) },
      player: { findFirst, create },
    } as unknown as PrismaService;
    const service = new ClubService(prisma);

    await expect(
      service.createPlayer({
        fullName: 'New Player',
        shirtNumber: 10,
        position: 'FW',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(create).not.toHaveBeenCalled();
  });

  it('does not expose another team player by ID', async () => {
    const prisma = {
      team: { findFirst: vi.fn().mockResolvedValue({ id: 'hagl-team' }) },
      player: { findFirst: vi.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const service = new ClubService(prisma);

    await expect(service.findPlayer('rival-player')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('supports public player lookup across teams with an optional team filter', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = {
      player: { findMany },
    } as unknown as PrismaService;
    const service = new ClubService(prisma);

    await service.listPublicPlayers({
      page: '2',
      limit: '20',
      teamId: 'team-2',
      position: 'FORWARD',
      search: 'Minh',
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          teamId: 'team-2',
          status: { not: 'RETIRED' },
          position: 'FW',
          fullName: { contains: 'Minh', mode: 'insensitive' },
        },
        skip: 20,
        take: 20,
      }),
    );
  });

  it('prevents deleting a player referenced by match data', async () => {
    const deletePlayer = vi.fn().mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Foreign key constraint', {
        code: 'P2003',
        clientVersion: 'test',
      }),
    );
    const prisma = {
      player: { delete: deletePlayer },
    } as unknown as PrismaService;
    const service = new ClubService(prisma);

    await expect(service.removeRosterPlayer('player-1')).rejects.toThrow(
      'retire the player instead',
    );
  });
});
