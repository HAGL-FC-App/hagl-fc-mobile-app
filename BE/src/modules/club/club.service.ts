import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PlayerPosition, PlayerStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreatePlayerDto, UpdatePlayerDto } from './dto/player.dto.js';
import {
  CreateRosterPlayerDto,
  CreateRosterStaffDto,
} from './dto/roster.dto.js';
import { CreateStaffDto, UpdateStaffDto } from './dto/staff.dto.js';

type PlayerQuery = {
  page?: string;
  limit?: string;
  search?: string;
  position?: string;
  status?: string;
  teamId?: string;
};

const publicPlayerSelect = {
  id: true,
  fullName: true,
  shirtNumber: true,
  position: true,
  dateOfBirth: true,
  nationality: true,
  height: true,
  weight: true,
  avatar: true,
  status: true,
} satisfies Prisma.PlayerSelect;

@Injectable()
export class ClubService {
  constructor(private readonly prisma: PrismaService) {}

  async listPlayers(query: PlayerQuery) {
    const teamId = await this.getPrimaryTeamId();
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 50, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }
    const position = this.parsePosition(query.position);
    const status = this.parseEnum(query.status, PlayerStatus, 'status');
    const search = query.search?.trim();
    return this.prisma.player.findMany({
      where: {
        teamId,
        ...(status ? { status } : { status: { not: PlayerStatus.RETIRED } }),
        ...(position ? { position } : {}),
        ...(search
          ? { fullName: { contains: search, mode: 'insensitive' } }
          : {}),
      },
      select: publicPlayerSelect,
      orderBy: [{ shirtNumber: 'asc' }, { fullName: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async listPublicPlayers(query: PlayerQuery) {
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 50, 'limit');
    if (limit > 100) {
      throw new BadRequestException('limit cannot exceed 100.');
    }

    const position = this.parsePosition(query.position);
    const status = this.parseEnum(query.status, PlayerStatus, 'status');
    const search = query.search?.trim();
    return this.prisma.player.findMany({
      where: {
        ...(query.teamId ? { teamId: query.teamId } : {}),
        ...(status ? { status } : { status: { not: PlayerStatus.RETIRED } }),
        ...(position ? { position } : {}),
        ...(search
          ? { fullName: { contains: search, mode: 'insensitive' } }
          : {}),
      },
      select: {
        ...publicPlayerSelect,
        team: {
          select: { id: true, name: true, shortName: true, logo: true },
        },
      },
      orderBy: [{ teamId: 'asc' }, { shirtNumber: 'asc' }, { fullName: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async findPublicPlayer(id: string) {
    const player = await this.prisma.player.findFirst({
      where: { id, status: { not: PlayerStatus.RETIRED } },
      select: {
        ...publicPlayerSelect,
        team: {
          select: { id: true, name: true, shortName: true, logo: true },
        },
      },
    });
    if (!player) {
      throw new NotFoundException('Player not found.');
    }
    return player;
  }

  async findPlayer(id: string) {
    const teamId = await this.getPrimaryTeamId();
    const player = await this.prisma.player.findFirst({
      where: { id, teamId },
      select: {
        ...publicPlayerSelect,
        team: {
          select: { id: true, name: true, shortName: true, logo: true },
        },
      },
    });
    if (!player) {
      throw new NotFoundException('Player not found.');
    }
    return player;
  }

  async listAdminPlayers() {
    const teamId = await this.getPrimaryTeamId();
    return this.prisma.player.findMany({
      where: { teamId, status: { not: PlayerStatus.RETIRED } },
      orderBy: [{ shirtNumber: 'asc' }, { fullName: 'asc' }],
    });
  }

  async createPlayer(dto: CreatePlayerDto) {
    const teamId = await this.getPrimaryTeamId();
    await this.ensureShirtNumberAvailable(teamId, dto.shirtNumber);
    const { dateOfBirth, ...data } = dto;
    return this.prisma.player.create({
      data: {
        ...data,
        teamId,
        ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}),
      },
    });
  }

  async updatePlayer(id: string, dto: UpdatePlayerDto) {
    const teamId = await this.getPrimaryTeamId();
    const player = await this.prisma.player.findFirst({
      where: { id, teamId },
      select: { id: true, shirtNumber: true },
    });
    if (!player) {
      throw new NotFoundException('Player not found.');
    }
    if (
      dto.shirtNumber !== undefined &&
      dto.shirtNumber !== player.shirtNumber
    ) {
      await this.ensureShirtNumberAvailable(teamId, dto.shirtNumber, id);
    }
    const { dateOfBirth, ...data } = dto;
    return this.prisma.player.update({
      where: { id },
      data: {
        ...data,
        ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}),
      },
    });
  }

  listRosterPlayers(teamId?: string) {
    return this.prisma.player.findMany({
      where: teamId ? { teamId } : {},
      orderBy: [{ teamId: 'asc' }, { shirtNumber: 'asc' }, { fullName: 'asc' }],
    });
  }

  async createRosterPlayer(dto: CreateRosterPlayerDto) {
    await this.ensureTeamExists(dto.teamId);
    await this.ensureShirtNumberAvailable(dto.teamId, dto.shirtNumber);
    const { dateOfBirth, ...data } = dto;
    return this.prisma.player.create({
      data: {
        ...data,
        ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}),
      },
    });
  }

  async updateRosterPlayer(id: string, dto: UpdatePlayerDto) {
    const player = await this.prisma.player.findUnique({
      where: { id },
      select: { id: true, teamId: true, shirtNumber: true },
    });
    if (!player) {
      throw new NotFoundException('Player not found.');
    }
    if (
      dto.shirtNumber !== undefined &&
      dto.shirtNumber !== player.shirtNumber
    ) {
      await this.ensureShirtNumberAvailable(player.teamId, dto.shirtNumber, id);
    }
    const { dateOfBirth, ...data } = dto;
    return this.prisma.player.update({
      where: { id },
      data: {
        ...data,
        ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}),
      },
    });
  }

  async removeRosterPlayer(id: string) {
    try {
      await this.prisma.player.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2003') {
          throw new ConflictException(
            'Player is referenced by match data; retire the player instead.',
          );
        }
        if (error.code === 'P2025') {
          throw new NotFoundException('Player not found.');
        }
      }
      throw error;
    }
  }

  async listStaff() {
    const teamId = await this.getPrimaryTeamId();
    return this.prisma.staff.findMany({
      where: { teamId },
      orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
    });
  }

  listPublicStaff(teamId?: string) {
    return this.prisma.staff.findMany({
      where: teamId ? { teamId } : {},
      include: {
        team: {
          select: { id: true, name: true, shortName: true, logo: true },
        },
      },
      orderBy: [{ teamId: 'asc' }, { role: 'asc' }, { fullName: 'asc' }],
    });
  }

  async findPublicStaff(id: string) {
    const staff = await this.prisma.staff.findUnique({
      where: { id },
      include: {
        team: {
          select: { id: true, name: true, shortName: true, logo: true },
        },
      },
    });
    if (!staff) {
      throw new NotFoundException('Staff member not found.');
    }
    return staff;
  }

  listRosterStaff(teamId?: string) {
    return this.prisma.staff.findMany({
      where: teamId ? { teamId } : {},
      orderBy: [{ teamId: 'asc' }, { role: 'asc' }, { fullName: 'asc' }],
    });
  }

  async createRosterStaff(dto: CreateRosterStaffDto) {
    await this.ensureTeamExists(dto.teamId);
    return this.prisma.staff.create({ data: dto });
  }

  async updateRosterStaff(id: string, dto: UpdateStaffDto) {
    const staff = await this.prisma.staff.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!staff) {
      throw new NotFoundException('Staff member not found.');
    }
    return this.prisma.staff.update({ where: { id }, data: dto });
  }

  async removeRosterStaff(id: string) {
    try {
      await this.prisma.staff.delete({ where: { id } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Staff member not found.');
      }
      throw error;
    }
  }

  async listAdminStaff() {
    return this.listStaff();
  }

  async createStaff(dto: CreateStaffDto) {
    const teamId = await this.getPrimaryTeamId();
    return this.prisma.staff.create({ data: { ...dto, teamId } });
  }

  async updateStaff(id: string, dto: UpdateStaffDto) {
    const teamId = await this.getPrimaryTeamId();
    const staff = await this.prisma.staff.findFirst({
      where: { id, teamId },
      select: { id: true },
    });
    if (!staff) {
      throw new NotFoundException('Staff member not found.');
    }
    return this.prisma.staff.update({ where: { id }, data: dto });
  }

  async removeStaff(id: string) {
    const teamId = await this.getPrimaryTeamId();
    const staff = await this.prisma.staff.findFirst({
      where: { id, teamId },
      select: { id: true },
    });
    if (!staff) {
      throw new NotFoundException('Staff member not found.');
    }
    await this.prisma.staff.delete({ where: { id } });
  }

  private async getPrimaryTeamId(): Promise<string> {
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

  private async ensureTeamExists(teamId: string): Promise<void> {
    const team = await this.prisma.team.findUnique({
      where: { id: teamId },
      select: { id: true },
    });
    if (!team) {
      throw new NotFoundException('Team not found.');
    }
  }

  private async ensureShirtNumberAvailable(
    teamId: string,
    shirtNumber: number,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.prisma.player.findFirst({
      where: {
        teamId,
        shirtNumber,
        status: { not: PlayerStatus.RETIRED },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        'This shirt number is already assigned to a player.',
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

  private parseEnum<T extends Record<string, string>>(
    value: string | undefined,
    values: T,
    field: string,
  ): T[keyof T] | undefined {
    if (value === undefined) {
      return undefined;
    }
    const match = Object.values(values).find(
      (candidate) => candidate === value,
    );
    if (!match) {
      throw new BadRequestException(`${field} is invalid.`);
    }
    return match as T[keyof T];
  }

  private parsePosition(value: string | undefined): PlayerPosition | undefined {
    if (value === undefined) {
      return undefined;
    }
    const aliases: Record<string, PlayerPosition> = {
      GOALKEEPER: PlayerPosition.GK,
      DEFENDER: PlayerPosition.DF,
      MIDFIELDER: PlayerPosition.MF,
      FORWARD: PlayerPosition.FW,
    };
    return (
      aliases[value.toUpperCase()] ??
      this.parseEnum(value, PlayerPosition, 'position')
    );
  }
}
