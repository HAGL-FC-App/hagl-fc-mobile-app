import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NewsService } from './news.service.js';

describe('NewsService', () => {
  it('filters public news and maps records to the mobile response shape', async () => {
    const publishedAt = new Date('2026-12-20T10:00:00.000Z');
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'news-1',
        title: 'HAGL wins',
        slug: 'hagl-wins',
        category: { name: 'Tin đội bóng' },
        publishedAt,
        thumbnail: null,
        summary: null,
        content: 'Match report',
        sources: [{ sourceName: 'HAGL', sourceUrl: 'https://example.com/news' }],
      },
    ]);
    const prisma = {
      news: { findMany },
    } as unknown as PrismaService;
    const service = new NewsService(prisma);

    const result = await service.listPublic({
      page: '2',
      limit: '5',
      categoryId: 'category-1',
      featured: 'true',
      search: 'HAGL',
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'PUBLISHED',
          categoryId: 'category-1',
          isFeatured: true,
        }),
        skip: 5,
        take: 5,
      }),
    );
    expect(result).toEqual([
      {
        id: 'news-1',
        title: 'HAGL wins',
        slug: 'hagl-wins',
        category: 'Tin đội bóng',
        publishedAt,
        thumbnail: '',
        summary: '',
        content: 'Match report',
        sourceRef: 'HAGL',
      },
    ]);
  });

  it('rejects invalid pagination instead of silently falling back', async () => {
    const prisma = {
      news: { findMany: vi.fn() },
    } as unknown as PrismaService;
    const service = new NewsService(prisma);

    await expect(service.listPublic({ page: '0' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
