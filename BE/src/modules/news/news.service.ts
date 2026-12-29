import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NewsStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateNewsDto, UpdateNewsDto } from './dto/news.dto.js';
import {
  CreateNewsCategoryDto,
  UpdateNewsCategoryDto,
} from './dto/news-category.dto.js';

type PublicNews = {
  id: string;
  title: string;
  slug: string;
  category: string;
  publishedAt: Date | null;
  thumbnail: string;
  summary: string;
  content: string;
  sourceRef: string;
  sourceUrl?: string;
};

const publicNewsInclude = {
  category: { select: { name: true } },
  sources: { select: { sourceName: true, sourceUrl: true }, take: 1 },
} satisfies Prisma.NewsInclude;

@Injectable()
export class NewsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublic(query: {
    page?: string;
    limit?: string;
    categoryId?: string;
    featured?: string;
    search?: string;
  }): Promise<PublicNews[]> {
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 10, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }

    let featured: boolean | undefined;
    if (query.featured !== undefined) {
      if (query.featured !== 'true' && query.featured !== 'false') {
        throw new BadRequestException('featured must be true or false.');
      }
      featured = query.featured === 'true';
    }

    const search = query.search?.trim();
    const where: Prisma.NewsWhereInput = {
      status: NewsStatus.PUBLISHED,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(featured !== undefined ? { isFeatured: featured } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { summary: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const offset = (page - 1) * limit;
    if (offset >= 25) return [];
    const news = await this.prisma.news.findMany({
      where,
      include: publicNewsInclude,
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
      skip: offset,
      take: Math.min(limit, 25 - offset),
    });

    return news.map((item) => this.toPublicNews(item));
  }

  listFeaturedPublic(limit = 5) {
    return this.listPublic({
      page: '1',
      limit: String(limit),
      featured: 'true',
    });
  }

  async findPublic(identifier: string, bySlug = false): Promise<PublicNews> {
    const news = await this.prisma.news.findFirst({
      where: {
        [bySlug ? 'slug' : 'id']: identifier,
        status: NewsStatus.PUBLISHED,
      },
      include: publicNewsInclude,
    });
    if (!news) {
      throw new NotFoundException('News article not found.');
    }
    return this.toPublicNews(news);
  }

  listPublicCategories() {
    return this.prisma.newsCategory.findMany({ orderBy: { name: 'asc' } });
  }

  async listAdmin(query: { page?: string; limit?: string }) {
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 10, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }
    return this.prisma.news.findMany({
      include: {
        category: { select: { id: true, name: true } },
        sources: true,
        author: { select: { id: true, fullName: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async create(dto: CreateNewsDto, authorId: string) {
    try {
      return await this.prisma.news.create({
        data: {
          categoryId: dto.categoryId,
          title: dto.title,
          slug: dto.slug,
          summary: dto.summary,
          content: dto.content,
          thumbnail: dto.thumbnail,
          authorId,
          ...(dto.sources ? { sources: { create: dto.sources } } : {}),
        },
        include: { category: true, sources: true },
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async update(id: string, dto: UpdateNewsDto) {
    try {
      const { sources, ...data } = dto;
      return await this.prisma.news.update({
        where: { id },
        data: {
          ...data,
          ...(sources
            ? {
                sources: {
                  deleteMany: {},
                  create: sources,
                },
              }
            : {}),
        },
        include: { category: true, sources: true },
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.prisma.news.delete({ where: { id } });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async setPublished(id: string, published: boolean) {
    if (published) {
      const row = await this.prisma.news.findUnique({
        where: { id },
        select: { content: true },
      });
      if (!row) throw new NotFoundException('News article not found.');
      if (!row.content.trim())
        throw new BadRequestException(
          'Hãy biên tập nội dung trước khi xuất bản tin tự động.',
        );
    }
    try {
      return await this.prisma.news.update({
        where: { id },
        data: published
          ? { status: NewsStatus.PUBLISHED, publishedAt: new Date() }
          : { status: NewsStatus.UNPUBLISHED },
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async setFeatured(id: string, isFeatured: boolean) {
    try {
      return await this.prisma.news.update({
        where: { id },
        data: { isFeatured },
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async createCategory(dto: CreateNewsCategoryDto) {
    try {
      return await this.prisma.newsCategory.create({ data: dto });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async updateCategory(id: string, dto: UpdateNewsCategoryDto) {
    try {
      return await this.prisma.newsCategory.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async removeCategory(id: string): Promise<void> {
    try {
      await this.prisma.newsCategory.delete({ where: { id } });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  private parsePositiveInteger(
    value: string | undefined,
    fallback: number,
    field: string,
  ): number {
    if (value === undefined) {
      return fallback;
    }
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      throw new BadRequestException(`${field} must be a positive integer.`);
    }
    return parsed;
  }

  private toPublicNews(
    news: Prisma.NewsGetPayload<{ include: typeof publicNewsInclude }>,
  ): PublicNews {
    return {
      id: news.id,
      title: news.title,
      slug: news.slug,
      category: news.category.name,
      publishedAt: news.publishedAt,
      thumbnail: news.thumbnail ?? '',
      summary: news.summary ?? '',
      content: news.content,
      sourceUrl: news.sources[0]?.sourceUrl,
      sourceRef:
        news.sources[0]?.sourceName ?? news.sources[0]?.sourceUrl ?? '',
    };
  }

  private throwForWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'A record with this unique value already exists.',
        );
      }
      if (error.code === 'P2003') {
        throw new ConflictException('The record is referenced by other data.');
      }
      if (error.code === 'P2025') {
        throw new NotFoundException('Record not found.');
      }
    }
    throw error;
  }
}
