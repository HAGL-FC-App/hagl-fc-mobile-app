import { ConflictException, NotFoundException } from '@nestjs/common';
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
});
