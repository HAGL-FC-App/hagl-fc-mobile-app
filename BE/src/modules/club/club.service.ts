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
import { CreateStaffDto, UpdateStaffDto } from './dto/staff.dto.js';

type PlayerQuery = {
  page?: string;
  limit?: string;
  search?: string;
  position?: string;
  status?: string;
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
  biography: true,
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

    const position = this.parseEnum(query.position, PlayerPosition, 'position');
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
      where: { teamId },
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

  async listStaff() {
    const teamId = await this.getPrimaryTeamId();
    return this.prisma.staff.findMany({
      where: { teamId },
      orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
    });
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

  private async ensureShirtNumberAvailable(
    teamId: string,
    shirtNumber: number,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.prisma.player.findFirst({
      where: {
        teamId,
        shirtNumber,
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
}
