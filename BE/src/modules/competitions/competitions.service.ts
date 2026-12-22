import {
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { MatchStatus, PlayerStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CreateCompetitionDto,
  UpdateCompetitionDto,
} from './dto/competition.dto.js';
import { CreateTeamDto, UpdateTeamDto } from './dto/team.dto.js';

const competitionWithMatches = {
  matches: {
    include: {
      homeTeam: {
        select: {
          id: true,
          name: true,
          shortName: true,
          logo: true,
          isPrimaryClub: true,
        },
      },
      awayTeam: {
        select: {
          id: true,
          name: true,
          shortName: true,
          logo: true,
          isPrimaryClub: true,
        },
      },
    },
  },
} satisfies Prisma.CompetitionInclude;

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

type StandingsTeam = {
  id: string;
  name: string;
  shortName: string | null;
  logo: string | null;
  isPrimaryClub: boolean;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};

@Injectable()
export class CompetitionsService {
  constructor(private readonly prisma: PrismaService) {}

  listPublicCompetitions() {
    return this.prisma.competition.findMany({
      orderBy: [{ season: 'desc' }, { name: 'asc' }],
    });
  }

  async findPublicCompetition(id: string) {
    const competition = await this.prisma.competition.findUnique({
      where: { id },
    });
    if (!competition) {
      throw new NotFoundException('Competition not found.');
    }
    return competition;
  }

  async listCompetitionMatches(id: string) {
    await this.findPublicCompetition(id);
    return this.prisma.match.findMany({
      where: { competitionId: id },
      include: matchListInclude,
      orderBy: [{ kickoffAt: 'asc' }, { id: 'asc' }],
    });
  }

  async findPublicTeam(id: string) {
    const team = await this.prisma.team.findUnique({
      where: { id },
      include: {
        players: {
          where: { status: { not: PlayerStatus.RETIRED } },
          select: {
            id: true,
            fullName: true,
            shirtNumber: true,
            position: true,
            avatar: true,
            status: true,
          },
          orderBy: [{ shirtNumber: 'asc' }, { fullName: 'asc' }],
        },
        staff: {
          select: { id: true, fullName: true, role: true, avatar: true },
          orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
        },
      },
    });
    if (!team) {
      throw new NotFoundException('Team not found.');
    }
    return team;
  }

  async getStandings(competitionId: string) {
    const competition = await this.getCompetitionWithMatches(competitionId);
    const primaryClub = await this.getPrimaryClub();
    const teams = new Map<string, StandingsTeam>();

    for (const match of competition.matches) {
      this.addTeam(teams, match.homeTeam);
      this.addTeam(teams, match.awayTeam);

      if (
        match.status !== MatchStatus.FINISHED ||
        match.resultConfirmedAt === null
      ) {
        continue;
      }

      const home = teams.get(match.homeTeamId)!;
      const away = teams.get(match.awayTeamId)!;
      home.played += 1;
      away.played += 1;
      home.goalsFor += match.homeScore;
      home.goalsAgainst += match.awayScore;
      away.goalsFor += match.awayScore;
      away.goalsAgainst += match.homeScore;

      if (match.homeScore > match.awayScore) {
        home.wins += 1;
        home.points += 3;
        away.losses += 1;
      } else if (match.homeScore < match.awayScore) {
        away.wins += 1;
        away.points += 3;
        home.losses += 1;
      } else {
        home.draws += 1;
        away.draws += 1;
        home.points += 1;
        away.points += 1;
      }
    }

    this.addTeam(teams, primaryClub);
    const standings = [...teams.values()]
      .map((team) => ({
        ...team,
        goalDifference: team.goalsFor - team.goalsAgainst,
      }))
      .sort(
        (a, b) =>
          b.points - a.points ||
          b.goalDifference - a.goalDifference ||
          b.goalsFor - a.goalsFor ||
          a.name.localeCompare(b.name) ||
          a.id.localeCompare(b.id),
      )
      .map((team, index) => ({ rank: index + 1, ...team }));

    return {
      competition: this.toCompetitionSummary(competition),
      updatedAt: this.latestUpdate(competition.matches),
      standings,
    };
  }

  async getClubOverview(competitionId: string) {
    const [standingsResult, primaryClub] = await Promise.all([
      this.getStandings(competitionId),
      this.getPrimaryClub(),
    ]);
    const clubStanding = standingsResult.standings.find(
      (row) => row.id === primaryClub.id,
    );
    if (!clubStanding) {
      throw new ServiceUnavailableException(
        'The primary club has no standings data for this competition.',
      );
    }

    const now = new Date();
    const teamFilter = {
      OR: [{ homeTeamId: primaryClub.id }, { awayTeamId: primaryClub.id }],
    } satisfies Prisma.MatchWhereInput;
    const [liveMatch, nextMatch, recentResults] = await Promise.all([
      this.prisma.match.findFirst({
        where: {
          competitionId,
          ...teamFilter,
          status: MatchStatus.LIVE,
        },
        include: matchListInclude,
      }),
      this.prisma.match.findFirst({
        where: {
          competitionId,
          ...teamFilter,
          status: MatchStatus.SCHEDULED,
          kickoffAt: { gte: now },
        },
        include: matchListInclude,
        orderBy: [{ kickoffAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.match.findMany({
        where: {
          competitionId,
          ...teamFilter,
          status: MatchStatus.FINISHED,
          resultConfirmedAt: { not: null },
        },
        include: matchListInclude,
        orderBy: [{ kickoffAt: 'desc' }, { id: 'asc' }],
        take: 5,
      }),
    ]);
    const form = recentResults.map((match) => ({
      matchId: match.id,
      result: this.getResultForTeam(match, primaryClub.id),
    }));
    const topThree = standingsResult.standings.slice(0, 3);
    const topThreePoints = topThree[2]?.points;

    return {
      competition: standingsResult.competition,
      updatedAt: standingsResult.updatedAt,
      club: {
        team: primaryClub,
        standing: clubStanding,
        form,
        pointsToTopThree:
          clubStanding.rank <= 3
            ? 0
            : topThreePoints === undefined
              ? null
              : Math.max(0, topThreePoints - clubStanding.points),
      },
      liveMatch,
      nextMatch,
      recentResults,
    };
  }

  listTeams() {
    return this.prisma.team.findMany({
      orderBy: [{ isPrimaryClub: 'desc' }, { name: 'asc' }],
    });
  }

  async createTeam(dto: CreateTeamDto) {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        if (dto.isPrimaryClub) {
          await transaction.team.updateMany({
            where: { isPrimaryClub: true },
            data: { isPrimaryClub: false },
          });
        }
        return transaction.team.create({ data: dto });
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async updateTeam(id: string, dto: UpdateTeamDto) {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        if (dto.isPrimaryClub) {
          await transaction.team.updateMany({
            where: { isPrimaryClub: true, id: { not: id } },
            data: { isPrimaryClub: false },
          });
        }
        return transaction.team.update({ where: { id }, data: dto });
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async removeTeam(id: string) {
    try {
      await this.prisma.team.delete({ where: { id } });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  listCompetitions() {
    return this.prisma.competition.findMany({
      orderBy: [{ season: 'desc' }, { name: 'asc' }],
    });
  }

  createCompetition(dto: CreateCompetitionDto) {
    return this.prisma.competition.create({ data: dto });
  }

  async updateCompetition(id: string, dto: UpdateCompetitionDto) {
    try {
      return await this.prisma.competition.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  async removeCompetition(id: string) {
    try {
      await this.prisma.competition.delete({ where: { id } });
    } catch (error) {
      this.throwForWriteError(error);
    }
  }

  private getCompetitionWithMatches(competitionId: string) {
    return this.prisma.competition
      .findUnique({
        where: { id: competitionId },
        include: competitionWithMatches,
      })
      .then((competition) => {
        if (!competition) {
          throw new NotFoundException('Competition not found.');
        }
        return competition;
      });
  }

  private async getPrimaryClub() {
    const team = await this.prisma.team.findFirst({
      where: { isPrimaryClub: true },
      select: {
        id: true,
        name: true,
        shortName: true,
        logo: true,
        isPrimaryClub: true,
      },
    });
    if (!team) {
      throw new ServiceUnavailableException(
        'The primary club team has not been configured.',
      );
    }
    return team;
  }

  private toCompetitionSummary(competition: {
    id: string;
    name: string;
    season: string;
    logo: string | null;
    currentMatchday: number | null;
  }) {
    return {
      id: competition.id,
      name: competition.name,
      season: competition.season,
      logo: competition.logo,
      currentMatchday: competition.currentMatchday,
    };
  }

  private latestUpdate(matches: Array<{ updatedAt: Date }>): Date | null {
    return matches.reduce<Date | null>(
      (latest, match) =>
        latest === null || match.updatedAt > latest ? match.updatedAt : latest,
      null,
    );
  }

  private addTeam(
    teams: Map<string, StandingsTeam>,
    team: {
      id: string;
      name: string;
      shortName: string | null;
      logo: string | null;
      isPrimaryClub: boolean;
    },
  ) {
    if (!teams.has(team.id)) {
      teams.set(team.id, {
        ...team,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
      });
    }
  }

  private getResultForTeam(
    match: {
      homeTeamId: string;
      awayTeamId: string;
      homeScore: number;
      awayScore: number;
    },
    teamId: string,
  ): 'WIN' | 'DRAW' | 'LOSS' {
    const teamScore =
      match.homeTeamId === teamId ? match.homeScore : match.awayScore;
    const opponentScore =
      match.homeTeamId === teamId ? match.awayScore : match.homeScore;
    if (teamScore > opponentScore) {
      return 'WIN';
    }
    if (teamScore < opponentScore) {
      return 'LOSS';
    }
    return 'DRAW';
  }

  private throwForWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException('A primary club is already configured.');
      }
      if (error.code === 'P2025') {
        throw new NotFoundException('Record not found.');
      }
      if (error.code === 'P2003') {
        throw new ConflictException(
          'The record is referenced by other football data.',
        );
      }
    }
    throw error;
  }
}
