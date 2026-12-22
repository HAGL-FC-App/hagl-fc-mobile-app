import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MatchStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';

const matchListInclude = {
  competition: {
    select: { id: true, name: true, season: true, logo: true },
  },
  homeTeam: {
    select: { id: true, name: true, shortName: true, logo: true },
  },
  awayTeam: {
    select: { id: true, name: true, shortName: true, logo: true },
  },
} satisfies Prisma.MatchInclude;

const matchDetailInclude = {
  ...matchListInclude,
  events: {
    orderBy: { minute: 'asc' },
    include: {
      team: { select: { id: true, name: true, shortName: true, logo: true } },
      player: { select: { id: true, fullName: true, shirtNumber: true } },
      relatedPlayer: {
        select: { id: true, fullName: true, shirtNumber: true },
      },
    },
  },
  lineups: {
    orderBy: [{ isStarting: 'desc' }, { shirtNumber: 'asc' }],
    include: {
      team: { select: { id: true, name: true, shortName: true, logo: true } },
      player: { select: { id: true, fullName: true, shirtNumber: true } },
    },
  },
} satisfies Prisma.MatchInclude;

type MatchListQuery = {
  page?: string;
  limit?: string;
  competitionId?: string;
  status?: string;
  from?: string;
  to?: string;
};

@Injectable()
export class MatchesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: MatchListQuery) {
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 10, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }

    const status = this.parseStatus(query.status);
    const from = this.parseDate(query.from, 'from');
    const to = this.parseDate(query.to, 'to');
    if (from && to && from > to) {
      throw new BadRequestException('from must be earlier than or equal to to.');
    }

    const kickoffAt =
      from || to
        ? {
            ...(from ? { gte: from } : {}),
            ...(to ? { lte: to } : {}),
          }
        : undefined;

    return this.prisma.match.findMany({
      where: {
        ...(query.competitionId ? { competitionId: query.competitionId } : {}),
        ...(status ? { status } : {}),
        ...(kickoffAt ? { kickoffAt } : {}),
      },
      include: matchListInclude,
      orderBy: [{ kickoffAt: 'asc' }, { id: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async findById(id: string) {
    const match = await this.prisma.match.findUnique({
      where: { id },
      include: matchDetailInclude,
    });
    if (!match) {
      throw new NotFoundException('Match not found.');
    }
    return match;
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

  private parseStatus(value: string | undefined): MatchStatus | undefined {
    if (value === undefined) {
      return undefined;
    }
    const status = Object.values(MatchStatus).find(
      (candidate) => candidate === value,
    );
    if (!status) {
      throw new BadRequestException('status is invalid.');
    }
    return status;
  }

  private parseDate(value: string | undefined, field: string) {
    if (value === undefined) {
      return undefined;
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`${field} must be a valid date.`);
    }
    return date;
  }
}
