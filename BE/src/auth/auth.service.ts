import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, User, UserRole, UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto.js';
import { MailerService } from './mailer.service.js';

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;

type AuthUser = Pick<
  User,
  'id' | 'fullName' | 'email' | 'phone' | 'avatar' | 'role' | 'createdAt'
>;

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly mailerService: MailerService,
  ) {}

  async register(dto: RegisterDto) {
    this.assertPasswordLength(dto.password);
    const passwordHash = await bcrypt.hash(dto.password, 12);

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const user = await transaction.user.create({
          data: {
            fullName: dto.fullName.trim(),
            email: this.normalizeEmail(dto.email),
            passwordHash,
            phone: dto.phone?.trim() || null,
            role: UserRole.USER,
          },
        });
        const session = await this.createSession(user, transaction);
        return this.toSessionResponse(user, session);
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    this.assertPasswordLength(dto.password);
    const user = await this.prisma.user.findUnique({
      where: { email: this.normalizeEmail(dto.email) },
    });

    if (
      !user ||
      user.status !== UserStatus.ACTIVE ||
      !(await bcrypt.compare(dto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const session = await this.createSession(user, this.prisma);
    return this.toSessionResponse(user, session);
  }

  async refresh(rawRefreshToken: string) {
    const payload = this.verifyRefreshToken(rawRefreshToken);
    const now = new Date();
    const tokenHash = this.hashToken(rawRefreshToken);
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt <= now ||
      storedToken.user.id !== payload.sub ||
      storedToken.user.status !== UserStatus.ACTIVE
    ) {
      throw new UnauthorizedException('Refresh token is invalid or expired.');
    }

    return this.prisma.$transaction(async (transaction) => {
      const revoked = await transaction.refreshToken.updateMany({
        where: {
          id: storedToken.id,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { revokedAt: now },
      });
      if (revoked.count !== 1) {
        throw new UnauthorizedException('Refresh token is invalid or expired.');
      }

      const user = await transaction.user.findUnique({
        where: { id: storedToken.userId },
      });
      if (!user || user.status !== UserStatus.ACTIVE) {
        throw new UnauthorizedException('Account is unavailable.');
      }

      const session = await this.createSession(user, transaction);
      return this.toSessionResponse(user, session);
    });
  }

  async logout(userId: string, refreshToken?: string): Promise<{ loggedOut: true }> {
    const now = new Date();
    if (refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: {
          userId,
          tokenHash: this.hashToken(refreshToken),
          revokedAt: null,
        },
        data: { revokedAt: now },
      });
    } else {
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
    }
    return { loggedOut: true };
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ changed: true }> {
    this.assertPasswordLength(dto.currentPassword);
    this.assertPasswordLength(dto.newPassword);
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from the current password.',
      );
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (
      !user ||
      !(await bcrypt.compare(dto.currentPassword, user.passwordHash))
    ) {
      throw new UnauthorizedException('Current password is incorrect.');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
    return { changed: true };
  }

  async forgotPassword(
    dto: ForgotPasswordDto,
  ): Promise<{ accepted: true }> {
    const rawToken = randomBytes(32).toString('base64url');
    const resetLink = this.mailerService.buildPasswordResetLink(rawToken);
    const user = await this.prisma.user.findUnique({
      where: { email: this.normalizeEmail(dto.email) },
    });

    if (!user || user.status !== UserStatus.ACTIVE) {
      return { accepted: true };
    }

    const tokenHash = this.hashToken(rawToken);
    await this.prisma.$transaction(async (transaction) => {
      await transaction.passwordResetToken.deleteMany({
        where: { userId: user.id },
      });
      await transaction.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
        },
      });
    });

    try {
      await this.mailerService.sendPasswordResetEmail(user.email, resetLink);
    } catch (error) {
      await this.prisma.passwordResetToken.deleteMany({ where: { tokenHash } });
      throw error;
    }

    return { accepted: true };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ reset: true }> {
    this.assertPasswordLength(dto.newPassword);
    const tokenHash = this.hashToken(dto.token);
    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });
    const now = new Date();

    if (
      !resetToken ||
      resetToken.usedAt ||
      resetToken.expiresAt <= now
    ) {
      throw new UnauthorizedException('Password reset token is invalid or expired.');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });
      if (consumed.count !== 1) {
        throw new UnauthorizedException(
          'Password reset token is invalid or expired.',
        );
      }

      await transaction.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      });
      await transaction.refreshToken.updateMany({
        where: { userId: resetToken.userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await transaction.passwordResetToken.deleteMany({
        where: { userId: resetToken.userId, id: { not: resetToken.id } },
      });
    });
    return { reset: true };
  }

  private async createSession(
    user: User,
    client: Pick<Prisma.TransactionClient, 'refreshToken'>,
  ): Promise<TokenPair> {
    const pair = this.createTokenPair(user);
    await client.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(pair.refreshToken),
        expiresAt: pair.refreshExpiresAt,
      },
    });
    return pair;
  }

  private createTokenPair(user: User): TokenPair {
    const accessSecret = this.requiredSecret('JWT_SECRET');
    const refreshSecret = this.requiredSecret('JWT_REFRESH_SECRET');
    if (accessSecret === refreshSecret) {
      throw new InternalServerErrorException(
        'JWT_REFRESH_SECRET must differ from JWT_SECRET.',
      );
    }

    const accessToken = jwt.sign(
      { role: user.role, tokenUse: 'access' },
      accessSecret,
      {
        algorithm: 'HS256',
        subject: user.id,
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      },
    );
    const refreshToken = jwt.sign(
      { tokenUse: 'refresh' },
      refreshSecret,
      {
        algorithm: 'HS256',
        subject: user.id,
        jwtid: randomUUID(),
        expiresIn: REFRESH_TOKEN_TTL_SECONDS,
      },
    );

    return {
      accessToken,
      refreshToken,
      refreshExpiresAt: new Date(
        Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000,
      ),
    };
  }

  private verifyRefreshToken(token: string): JwtPayload {
    const secret = this.requiredSecret('JWT_REFRESH_SECRET');
    try {
      const verified = jwt.verify(token, secret, { algorithms: ['HS256'] });
      if (
        typeof verified === 'string' ||
        typeof verified.sub !== 'string' ||
        verified.tokenUse !== 'refresh'
      ) {
        throw new UnauthorizedException('Invalid refresh token.');
      }
      return verified;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new UnauthorizedException('Invalid or expired refresh token.');
      }
      throw error;
    }
  }

  private toSessionResponse(user: User, session: TokenPair) {
    const safeUser: AuthUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      role: user.role,
      createdAt: user.createdAt,
    };

    return {
      user: safeUser,
      token: session.accessToken,
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      tokenType: 'Bearer' as const,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    };
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private assertPasswordLength(password: string): void {
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException(
        'Password must be no more than 72 bytes when encoded as UTF-8.',
      );
    }
  }

  private requiredSecret(name: string): string {
    const secret = this.configService.get<string>(name);
    if (!secret || secret.length < 32) {
      throw new InternalServerErrorException(
        `${name} must be configured with at least 32 characters.`,
      );
    }
    return secret;
  }
}
