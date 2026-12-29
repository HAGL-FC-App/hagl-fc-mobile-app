// Approved 2026-12-29 snapshot. Only the production pilot service runs this import.
import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const data = JSON.parse(
  readFileSync(new URL('./vleague-20261229.json', import.meta.url), 'utf8'),
);
const primary = 'Hoàng Anh Gia Lai';
const league = 'LPBank V.League 1';
const current = 'vl1-2026-27';
const seasons = { '2025/26': 'vl1-2025-26', '2026/27': current };
const mockProducts = [
  'ao-dau-san-nha-hagl-2024-25',
  'ao-dau-san-khach-hagl-2024-25',
  'ao-polo-di-chuyen-clb-hagl-navy',
  'khan-len-co-dong-pleiku-oi',
];
const mockNews = [
  'hagl-chuan-bi-ky-luong-truoc-tran-dai-chien-pleiku',
  'lich-thi-dau-giai-doan-luot-ve-vleague-1-hagl',
  'thong-bao-dac-quyen-hoi-vien-vang-hagl',
];
const protectedCounts = async (db) => ({
  users: await db.user.count(),
  orders: await db.order.count(),
  items: await db.orderItem.count(),
  addresses: await db.userAddress.count(),
  favorites: await db.userFavorite.count(),
});

async function publish(db) {
  // Serialize concurrent releases. The competition marker commits with the entire snapshot.
  await db.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(2026122901)`;
  if (await db.competition.findUnique({ where: { id: current } }))
    return { alreadyPublished: true };
  const before = await protectedCounts(db);
  const club = await db.team.findFirstOrThrow({
    where: { name: primary, isPrimaryClub: true },
  });
  const sample = await db.competition.findFirstOrThrow({
    where: { name: league, season: '2024/25' },
  });
  const editor = await db.news.findFirstOrThrow({
    where: { slug: { in: mockNews } },
    select: { authorId: true },
  });
  const teamIds = new Map();
  for (const [name, logo] of Object.entries(data.teams)) {
    const legacy = {
      'Hà Nội': 'Hà Nội FC',
      'Becamex TP. Hồ Chí Minh': 'Becamex Bình Dương',
    }[name];
    const team = await db.team.findFirst({
      where: { name: { in: legacy ? [name, legacy] : [name] } },
    });
    const row = team
      ? await db.team.update({
          where: { id: team.id },
          data: { name, logo, ...(legacy ? { shortName: null } : {}) },
        })
      : await db.team.create({ data: { name, logo } });
    teamIds.set(name, row.id);
  }
  assert.equal(teamIds.get(primary), club.id);
  // Only replace the three demo fixtures, never a season with extra records.
  const oldCount = await db.match.count({
    where: { competitionId: sample.id },
  });
  assert.equal(oldCount, 3, 'Unexpected demo fixture count');
  await db.match.deleteMany({ where: { competitionId: sample.id } });
  await db.competition.delete({ where: { id: sample.id } });
  for (const [season, id] of Object.entries(seasons)) {
    await db.competition.create({
      data: {
        id,
        name: league,
        season,
        currentMatchday: id === current ? 13 : 26,
      },
    });
  }
  const matches = new Map();
  const fixtures = data.fixtures.map((item, i) => {
    const id = 'vl-fixture-' + i;
    if (item.season === '2026/27' && [item.home, item.away].includes(primary))
      matches.set(item.matchday, id);
    const finished = item.status === 'FINISHED';
    const kickoffAt = new Date(item.kickoffAt);
    assert.ok(Number.isFinite(+kickoffAt) && item.matchday > 0);
    return {
      id,
      competitionId: seasons[item.season],
      matchday: item.matchday,
      homeTeamId: teamIds.get(item.home),
      awayTeamId: teamIds.get(item.away),
      status: item.status,
      kickoffAt,
      venue: item.venue,
      homeScore: item.homeScore ?? 0,
      awayScore: item.awayScore ?? 0,
      resultConfirmedAt: finished ? new Date() : null,
    };
  });
  assert.equal(fixtures.filter((f) => f.status === 'FINISHED').length, 273);
  assert.equal(fixtures.length, 329);
  await db.match.createMany({ data: fixtures });

  const ids = new Map();
  const key = (team, name) => team + ' / ' + name;
  const demo = await db.player.findMany({ where: { teamId: club.id } });
  const obsolete = demo.filter(
    (p) =>
      !data.players.some((r) => r.fullName === p.fullName) &&
      p.avatar?.includes('placehold.co'),
  );
  await db.player.updateMany({
    where: { id: { in: obsolete.map((p) => p.id) } },
    data: { status: 'RETIRED' },
  });
  for (const p of data.players) {
    const old = demo.find((r) => r.fullName === p.fullName);
    const fields = {
      ...p,
      teamId: club.id,
      dateOfBirth: new Date(p.dateOfBirth),
      biography: null,
      status: 'ACTIVE',
    };
    const row = old
      ? await db.player.update({ where: { id: old.id }, data: fields })
      : await db.player.create({ data: fields });
    ids.set(key(primary, p.fullName), row.id);
  }
  for (const staff of data.staff) {
    if (
      !(await db.staff.findFirst({
        where: { teamId: club.id, fullName: staff.fullName },
      }))
    )
      await db.staff.create({ data: { ...staff, teamId: club.id } });
  }
  const opponents = [];
  const lineups = data.lineups.map(
    ([round, team, isStarting, shirtNumber, fullName, position], i) => {
      const teamId = teamIds.get(team);
      const ref = key(team, fullName);
      if (!ids.has(ref)) {
        assert.notEqual(team, primary);
        const id = 'vl-player-' + i;
        opponents.push({ id, teamId, fullName, shirtNumber, position });
        ids.set(ref, id);
      }
      return {
        matchId: matches.get(round),
        playerId: ids.get(ref),
        teamId,
        shirtNumber,
        position,
        isStarting,
      };
    },
  );
  await db.player.createMany({ data: opponents });
  await db.matchLineup.createMany({ data: lineups });
  await db.matchEvent.createMany({
    data: data.events.map(([round, team, time, eventType, name]) => {
      const playerId = ids.get(key(team, name)) ?? null;
      if (!playerId) assert.equal(eventType, 'YELLOW_CARD');
      return {
        matchId: matches.get(round),
        teamId: teamIds.get(team),
        playerId,
        eventType,
        minute: parseInt(time, 10),
        description: time.includes('+') ? name + ' (' + time + '′)' : name,
      };
    }),
  });

  await db.news.updateMany({
    where: { slug: { in: mockNews } },
    data: { status: 'UNPUBLISHED', isFeatured: false },
  });
  const category = await db.newsCategory.findUniqueOrThrow({
    where: { slug: 'tin-doi-bong' },
  });
  for (const [date, title, summary, sourceUrl, thumbnail] of data.news) {
    await db.news.create({
      data: {
        title,
        slug: sourceUrl.split('/').pop(),
        categoryId: category.id,
        summary,
        content: summary,
        thumbnail,
        authorId: editor.authorId,
        isFeatured: true,
        status: 'PUBLISHED',
        publishedAt: new Date(date + 'T00:00:00+07:00'),
        sources: { create: { sourceName: 'HAGL FC', sourceUrl } },
      },
    });
  }
  // Keep all historical variants, prices and references from existing orders.
  await db.product.updateMany({
    where: { slug: { in: mockProducts } },
    data: { status: 'DISCONTINUED', isFeatured: false },
  });
  for (const [
    i,
    [name, basePrice, sizes, url, thumbnail],
  ] of data.products.entries()) {
    const category = await db.productCategory.findUniqueOrThrow({
      where: { slug: i === 3 ? 'phu-kien' : 'ao-dau' },
    });
    await db.product.create({
      data: {
        name,
        basePrice,
        slug: url.split('/').pop(),
        thumbnail,
        categoryId: category.id,
        description: 'Cửa hàng HAGL FC • ' + url,
        isFeatured: i === 0,
        status: 'OUT_OF_STOCK',
        images: { create: { imageUrl: thumbnail } },
        variants: {
          create: sizes.map((size) => ({
            sku: 'HAGL-2627-' + i + '-' + (size ?? 'ONE'),
            size,
            price: basePrice,
            stock: 0,
          })),
        },
      },
    });
  }
  const after = await protectedCounts(db);
  assert.deepEqual(after, before);
  const players = await db.player.count({
    where: { teamId: club.id, status: { not: 'RETIRED' } },
  });
  assert.equal(players, 27);
  return {
    before,
    after,
    players,
    fixtures: fixtures.length,
    lineups: lineups.length,
    events: data.events.length,
  };
}
const prisma = new PrismaClient();
try {
  const result = await prisma.$transaction(publish, {
    isolationLevel: 'RepeatableRead',
    timeout: 90000,
  });
  console.log('VLEAGUE_RELEASE', JSON.stringify(result));
} finally {
  await prisma.$disconnect();
}
