import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  Injectable,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';
import { createHash, createPublicKey, type JsonWebKey } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { PrismaService } from '../../prisma/prisma.service.js';

const issuer = 'https://token.actions.githubusercontent.com';
const audience = 'https://hagl-fc-api-2w22.onrender.com/api/v1/news-intake';
const repo = 'HAGL-FC-App/hagl-fc-mobile-app';
const sources = new Map([
  ['haglfc.vn', 'HAGL FC'],
  ['baogialai.com.vn', 'Báo Gia Lai'],
  ['vpf.vn', 'VPF'],
]);
const imageHosts = new Set([
  ...sources.keys(),
  'cdn.haglfc.vn',
  'hagl-cdn.khc.app',
  'cdn.baogialai.com.vn',
  'image.baogialai.com.vn',
]);
type Key = JsonWebKey & { kid: string };

@Injectable()
export class WorkflowGuard implements CanActivate {
  private keys?: Promise<Key[]>;
  private expires = 0;

  private getKeys() {
    if (!this.keys || Date.now() > this.expires) {
      this.expires = Date.now() + 300000;
      this.keys = fetch(issuer + '/.well-known/jwks', {
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      })
        .then(async (res) => {
          if (!res.ok) throw new Error('OIDC key endpoint unavailable');
          return ((await res.json()) as { keys: Key[] }).keys;
        })
        .catch((err) => {
          this.expires = Date.now() + 10000;
          throw err;
        });
    }
    return this.keys;
  }

  async canActivate(context: ExecutionContext) {
    const auth = context
      .switchToHttp()
      .getRequest<{ headers: { authorization?: string } }>()
      .headers.authorization;
    const token = auth?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) throw new UnauthorizedException();
    try {
      const header = jwt.decode(token, { complete: true })?.header;
      if (header?.alg !== 'RS256' || !header.kid) throw new Error();
      const jwk = (await this.getKeys()).find(
        (k) => k.kid === header.kid && k.kty === 'RSA',
      );
      if (!jwk) throw new Error();
      const claims = jwt.verify(
        token,
        createPublicKey({ key: jwk, format: 'jwk' }),
        {
          issuer,
          audience,
          algorithms: ['RS256'],
          maxAge: '6m',
        },
      );
      if (
        typeof claims === 'string' ||
        !claims.exp ||
        claims.repository_id !== '1424081553' ||
        claims.repository !== repo ||
        claims.ref !== 'refs/heads/main' ||
        claims.workflow_ref !==
          repo + '/.github/workflows/news-review.yml@refs/heads/main' ||
        !['schedule', 'workflow_dispatch'].includes(claims.event_name)
      )
        throw new Error();
      return true;
    } catch {
      throw new UnauthorizedException('Invalid news workflow identity');
    }
  }
}

class Candidate {
  @IsString() @Length(1, 400) title!: string;
  @IsString() @Length(1, 2048) url!: string;
  @IsString() @Length(1, 2048) thumbnail!: string;
  @IsString() @Length(0, 1000) summary!: string;
}
class Batch {
  @IsArray()
  @ArrayMaxSize(25)
  @ValidateNested({ each: true })
  @Type(() => Candidate)
  items!: Candidate[];
}

function safeUrl(value: string, image = false) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new BadRequestException('Invalid URL');
  }
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.port ||
    !(image ? imageHosts : sources).has(url.hostname)
  )
    throw new BadRequestException('Invalid source');
  return url;
}

@Controller('news-intake')
@UseGuards(WorkflowGuard)
export class NewsIntakeController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async collect(@Body() body: Batch) {
    const entries = body.items.map((item) => {
      const source = safeUrl(item.url);
      const sourceUrl = source.origin + source.pathname;
      const key = createHash('sha256').update(sourceUrl).digest('hex');
      return {
        key,
        sourceUrl,
        title: item.title.trim(),
        thumbnail: safeUrl(item.thumbnail, true).href,
        sourceName: sources.get(source.hostname)!,
        summary: item.summary.trim(),
      };
    });
    return this.prisma.$transaction(
      async (tx) => {
        const author = await tx.user.findUniqueOrThrow({
          where: { email: 'editor@example.invalid' },
          select: { id: true },
        });
        const category = await tx.newsCategory.findUniqueOrThrow({
          where: { slug: 'tin-doi-bong' },
        });
        let created = 0;
        for (const entry of entries) {
          const claimed = await tx.newsReceipt.createMany({
            data: [{ key: entry.key }],
            skipDuplicates: true,
          });
          if (!claimed.count) continue;
          const existing = await tx.news.findFirst({
            where: {
              OR: [
                { sources: { some: { sourceUrl: entry.sourceUrl } } },
                { title: { equals: entry.title, mode: 'insensitive' } },
              ],
            },
            select: { id: true },
          });
          if (existing) continue;
          await tx.news.create({
            data: {
              status: 'DRAFT',
              authorId: author.id,
              categoryId: category.id,
              slug: 'feed-' + entry.key,
              title: entry.title,
              thumbnail: entry.thumbnail,
              summary: entry.summary,
              content: '',
              sources: {
                create: {
                  sourceName: entry.sourceName,
                  sourceUrl: entry.sourceUrl,
                },
              },
            },
          });
          created++;
        }
        return { received: entries.length, created };
      },
      { timeout: 30000 },
    );
  }
}
