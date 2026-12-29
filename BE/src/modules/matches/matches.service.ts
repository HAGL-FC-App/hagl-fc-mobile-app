import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { MatchStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateMatchDto, UpdateMatchDto } from './dto/match.dto.js';
import {
  MatchEventEntryDto,
  MatchLineupEntryDto,
  UpdateMatchEventDto,
} from './dto/match-details.dto.js';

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

const matchEventInclude = {
  team: { select: { id: true, name: true, shortName: true, logo: true } },
  player: { select: { id: true, fullName: true, shirtNumber: true } },
  relatedPlayer: {
    select: { id: true, fullName: true, shirtNumber: true },
  },
} satisfies Prisma.MatchEventInclude;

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
    const clubTeamId = await this.getPrimaryClubTeamId();
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 10, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }

    const status = this.parseStatus(query.status);
    const from = this.parseDate(query.from, 'from');
    const to = this.parseDate(query.to, 'to');
    if (from && to && from > to) {
      throw new BadRequestException(
        'from must be earlier than or equal to to.',
      );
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
        OR: [{ homeTeamId: clubTeamId }, { awayTeamId: clubTeamId }],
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
    const clubTeamId = await this.getPrimaryClubTeamId();
    const match = await this.prisma.match.findUnique({
      where: {
        id,
        OR: [{ homeTeamId: clubTeamId }, { awayTeamId: clubTeamId }],
      },
      include: matchDetailInclude,
    });
    if (!match) {
      throw new NotFoundException('Match not found.');
    }
    return match;
  }

  async getLineups(id: string) {
    const match = await this.findById(id);
    return match.lineups;
  }

  async getEvents(id: string) {
    const match = await this.findById(id);
    return match.events;
  }

  async getLatestForPrimaryClub() {
    const teamId = await this.getPrimaryClubTeamId();
    return this.prisma.match.findFirst({
      where: {
        OR: [{ homeTeamId: teamId }, { awayTeamId: teamId }],
        status: MatchStatus.FINISHED,
        resultConfirmedAt: { not: null },
      },
      include: matchListInclude,
      orderBy: [{ kickoffAt: 'desc' }, { id: 'asc' }],
    });
  }

  async getUpcomingForPrimaryClub(limit = 5) {
    const teamId = await this.getPrimaryClubTeamId();
    return this.prisma.match.findMany({
      where: {
        OR: [{ homeTeamId: teamId }, { awayTeamId: teamId }],
        status: MatchStatus.SCHEDULED,
        kickoffAt: { gte: new Date() },
      },
      include: matchListInclude,
      orderBy: [{ kickoffAt: 'asc' }, { id: 'asc' }],
      take: limit,
    });
  }

  async listAdmin(query: MatchListQuery) {
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 10, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }

    return this.prisma.match.findMany({
      where: {
        ...(query.competitionId ? { competitionId: query.competitionId } : {}),
        ...(query.status ? { status: this.parseStatus(query.status) } : {}),
      },
      include: matchListInclude,
      orderBy: [{ kickoffAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async create(dto: CreateMatchDto) {
    this.validateTeams(dto.homeTeamId, dto.awayTeamId);
    if (
      dto.status === MatchStatus.FINISHED &&
      (dto.homeScore === undefined || dto.awayScore === undefined)
    ) {
      throw new BadRequestException(
        'Both scores are required for a finished match.',
      );
    }
    try {
      return await this.prisma.match.create({
        data: {
          competitionId: dto.competitionId,
          homeTeamId: dto.homeTeamId,
          awayTeamId: dto.awayTeamId,
          matchday: dto.matchday,
          kickoffAt: new Date(dto.kickoffAt),
          ...(dto.venue !== undefined ? { venue: dto.venue } : {}),
          ...(dto.status ? { status: dto.status } : {}),
          ...(dto.homeScore !== undefined ? { homeScore: dto.homeScore } : {}),
          ...(dto.awayScore !== undefined ? { awayScore: dto.awayScore } : {}),
        },
        include: matchListInclude,
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async update(id: string, dto: UpdateMatchDto) {
    const existing = await this.prisma.match.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Match not found.');
    }
    const homeTeamId = dto.homeTeamId ?? existing.homeTeamId;
    const awayTeamId = dto.awayTeamId ?? existing.awayTeamId;
    this.validateTeams(homeTeamId, awayTeamId);
    if (
      dto.status === MatchStatus.FINISHED &&
      (dto.homeScore === undefined || dto.awayScore === undefined)
    ) {
      throw new BadRequestException(
        'Both scores are required when finishing a match.',
      );
    }
    const resultChanged =
      (dto.status !== undefined && dto.status !== existing.status) ||
      (dto.homeScore !== undefined && dto.homeScore !== existing.homeScore) ||
      (dto.awayScore !== undefined && dto.awayScore !== existing.awayScore) ||
      homeTeamId !== existing.homeTeamId ||
      awayTeamId !== existing.awayTeamId ||
      (dto.competitionId !== undefined &&
        dto.competitionId !== existing.competitionId);
    try {
      const { kickoffAt, ...data } = dto;
      return await this.prisma.match.update({
        where: { id },
        data: {
          ...data,
          ...(kickoffAt ? { kickoffAt: new Date(kickoffAt) } : {}),
          ...(resultChanged ? { resultConfirmedAt: null } : {}),
        },
        include: matchListInclude,
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.match.delete({ where: { id } });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async confirmResult(id: string) {
    const match = await this.prisma.match.findUnique({ where: { id } });
    if (!match) {
      throw new NotFoundException('Match not found.');
    }
    if (match.status !== MatchStatus.FINISHED) {
      throw new ConflictException(
        'Only finished matches can have their result confirmed.',
      );
    }
    if (!match.resultConfirmedAt) {
      const { count } = await this.prisma.match.updateMany({
        where: {
          id,
          status: MatchStatus.FINISHED,
          resultConfirmedAt: null,
        },
        data: { resultConfirmedAt: new Date() },
      });
      if (count === 0) {
        const latest = await this.prisma.match.findUnique({ where: { id } });
        if (!latest) {
          throw new NotFoundException('Match not found.');
        }
        if (latest.status !== MatchStatus.FINISHED) {
          throw new ConflictException(
            'Only finished matches can have their result confirmed.',
          );
        }
      }
    }
    return this.prisma.match.findUnique({
      where: { id },
      include: matchListInclude,
    });
  }

  async replaceLineups(id: string, lineups: MatchLineupEntryDto[]) {
    const match = await this.getMatchForAdmin(id);
    this.validateNoDuplicatePlayers(lineups.map((lineup) => lineup.playerId));
    const participantIds = new Set([match.homeTeamId, match.awayTeamId]);
    for (const lineup of lineups) {
      if (!participantIds.has(lineup.teamId)) {
        throw new BadRequestException(
          'Lineup team must be one of the teams in the match.',
        );
      }
    }

    await this.validatePlayersBelongToTeams(
      lineups.map(({ playerId, teamId }) => ({ playerId, teamId })),
    );
    await this.prisma.$transaction(async (transaction) => {
      await transaction.matchLineup.deleteMany({ where: { matchId: id } });
      if (lineups.length > 0) {
        await transaction.matchLineup.createMany({
          data: lineups.map((lineup) => ({
            ...lineup,
            matchId: id,
            isStarting: lineup.isStarting ?? false,
            formationPosition: lineup.formationPosition ?? null,
          })),
        });
      }
      await transaction.match.update({
        where: { id },
        data: { updatedAt: new Date() },
      });
    });

    return this.prisma.matchLineup.findMany({
      where: { matchId: id },
      include: {
        team: { select: { id: true, name: true, shortName: true, logo: true } },
        player: { select: { id: true, fullName: true, shirtNumber: true } },
      },
      orderBy: [{ isStarting: 'desc' }, { shirtNumber: 'asc' }],
    });
  }

  async replaceEvents(id: string, events: MatchEventEntryDto[]) {
    const match = await this.getMatchForAdmin(id);
    const participantIds = new Set([match.homeTeamId, match.awayTeamId]);
    for (const event of events) {
      if (!participantIds.has(event.teamId)) {
        throw new BadRequestException(
          'Event team must be one of the teams in the match.',
        );
      }
    }
    await this.validatePlayersBelongToTeams(
      events.flatMap((event) => this.getEventPlayerEntries(event)),
    );

    await this.prisma.$transaction(async (transaction) => {
      await transaction.matchEvent.deleteMany({ where: { matchId: id } });
      if (events.length > 0) {
        await transaction.matchEvent.createMany({
          data: events.map((event) => ({
            ...event,
            matchId: id,
            playerId: event.playerId ?? null,
            relatedPlayerId: event.relatedPlayerId ?? null,
            description: event.description ?? null,
          })),
        });
      }
      await transaction.match.update({
        where: { id },
        data: { updatedAt: new Date() },
      });
    });

    return this.prisma.matchEvent.findMany({
      where: { matchId: id },
      include: matchEventInclude,
      orderBy: [{ minute: 'asc' }, { id: 'asc' }],
    });
  }

  async createEvent(id: string, event: MatchEventEntryDto) {
    const match = await this.getMatchForAdmin(id);
    this.validateEventTeam(match, event.teamId);
    await this.validatePlayersBelongToTeams(this.getEventPlayerEntries(event));
    return this.prisma.matchEvent.create({
      data: { ...event, matchId: id },
      include: matchEventInclude,
    });
  }

  async updateEvent(id: string, eventId: string, dto: UpdateMatchEventDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException(
        'At least one match event field must be provided.',
      );
    }
    const match = await this.getMatchForAdmin(id);
    const existing = await this.prisma.matchEvent.findFirst({
      where: { id: eventId, matchId: id },
    });
    if (!existing) {
      throw new NotFoundException('Match event not found.');
    }
    const teamId = dto.teamId ?? existing.teamId;
    this.validateEventTeam(match, teamId);
    await this.validatePlayersBelongToTeams([
      ...(dto.playerId !== undefined || existing.playerId !== null
        ? [{ playerId: dto.playerId ?? existing.playerId!, teamId }]
        : []),
      ...(dto.relatedPlayerId !== undefined || existing.relatedPlayerId !== null
        ? [
            {
              playerId: dto.relatedPlayerId ?? existing.relatedPlayerId!,
              teamId,
            },
          ]
        : []),
    ]);

    return this.prisma.matchEvent.update({
      where: { id: eventId },
      data: dto,
      include: matchEventInclude,
    });
  }

  async removeEvent(id: string, eventId: string) {
    await this.getMatchForAdmin(id);
    const { count } = await this.prisma.matchEvent.deleteMany({
      where: { id: eventId, matchId: id },
    });
    if (count === 0) {
      throw new NotFoundException('Match event not found.');
    }
  }

  private async getPrimaryClubTeamId(): Promise<string> {
    const team = await this.prisma.team.findFirst({
      where: { isPrimaryClub: true },
      select: { id: true },
    });
    if (!team) {
      throw new ServiceUnavailableException(
        'The primary club team has not been configured.',
      );
    }
    return team.id;
  }

  private validateTeams(homeTeamId: string, awayTeamId: string): void {
    if (homeTeamId === awayTeamId) {
      throw new BadRequestException('A team cannot play against itself.');
    }
  }

  private async getMatchForAdmin(id: string) {
    const match = await this.prisma.match.findUnique({
      where: { id },
      select: { id: true, homeTeamId: true, awayTeamId: true },
    });
    if (!match) {
      throw new NotFoundException('Match not found.');
    }
    return match;
  }

  private validateEventTeam(
    match: { homeTeamId: string; awayTeamId: string },
    teamId: string,
  ) {
    if (teamId !== match.homeTeamId && teamId !== match.awayTeamId) {
      throw new BadRequestException(
        'Event team must be one of the teams in the match.',
      );
    }
  }

  private getEventPlayerEntries(event: MatchEventEntryDto) {
    return [
      ...(event.playerId
        ? [{ playerId: event.playerId, teamId: event.teamId }]
        : []),
      ...(event.relatedPlayerId
        ? [{ playerId: event.relatedPlayerId, teamId: event.teamId }]
        : []),
    ];
  }

  private async validatePlayersBelongToTeams(
    entries: Array<{ playerId: string; teamId: string }>,
  ): Promise<void> {
    if (entries.length === 0) {
      return;
    }
    const playerIds = [...new Set(entries.map((entry) => entry.playerId))];
    const players = await this.prisma.player.findMany({
      where: { id: { in: playerIds } },
      select: { id: true, teamId: true },
    });
    const playerTeams = new Map(
      players.map((player) => [player.id, player.teamId]),
    );
    for (const entry of entries) {
      if (playerTeams.get(entry.playerId) !== entry.teamId) {
        throw new BadRequestException(
          'Match events and lineups must reference a player from the selected team.',
        );
      }
    }
  }

  private validateNoDuplicatePlayers(playerIds: string[]): void {
    if (new Set(playerIds).size !== playerIds.length) {
      throw new BadRequestException(
        'A player can only appear once in a match lineup.',
      );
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

  private throwForWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2003') {
        throw new ConflictException(
          'Related football data prevents this operation.',
        );
      }
      if (error.code === 'P2025') {
        throw new NotFoundException('Match not found.');
      }
    }
    throw error;
  }
}
