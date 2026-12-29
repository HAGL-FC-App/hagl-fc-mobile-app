import { PrismaClient } from '@prisma/client';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const db = new PrismaClient();
const articles = JSON.parse(
  readFileSync(new URL('./news-20261229.json', import.meta.url), 'utf8'),
);
const key = 'release:20261229:22';
const counts = async (tx) => ({
  users: await tx.user.count(),
  admins: await tx.user.count({ where: { role: 'ADMIN', status: 'ACTIVE' } }),
  orders: await tx.order.count(),
  items: await tx.orderItem.count(),
  addresses: await tx.userAddress.count(),
  favorites: await tx.userFavorite.count(),
});
const categorySlugs = {
  'Học viện': 'hoc-vien',
  'Cộng đồng': 'cong-dong',
  'Cầu thủ': 'cau-thu',
  'Tin CLB': 'tin-doi-bong',
  'Trước trận': 'truoc-tran',
  'Kết quả': 'ket-qua',
};
try {
  const result = await db.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(2026122902)`;
      if (await tx.newsReceipt.findUnique({ where: { key } }))
        return { alreadyPublished: true };
      const before = await counts(tx);
      const editor = await tx.user.findUniqueOrThrow({
        where: { email: 'editor@example.invalid' },
        select: { id: true },
      });
      const team = await tx.team.findFirstOrThrow({
        where: { isPrimaryClub: true },
      });
      for (const [shirtNumber, fullName] of [
        [1, 'Huỳnh Trần Bảo Duy'],
        [39, 'Nguyễn Thành Lợi'],
      ]) {
        const updated = await tx.player.updateMany({
          where: { teamId: team.id, position: 'GK', shirtNumber, fullName },
          data: { nationality: 'Việt Nam' },
        });
        assert.equal(updated.count, 1);
      }
      assert.equal(articles.length, 22);
      for (const item of articles) {
        const slug = categorySlugs[item.category];
        assert.ok(slug);
        const category = await tx.newsCategory.upsert({
          where: { slug },
          update: {},
          create: { slug, name: item.category },
        });
        const existing = await tx.newsSource.findFirst({
          where: { sourceUrl: item.sources[0].sourceUrl },
        });
        if (existing) continue;
        await tx.news.create({
          data: {
            categoryId: category.id,
            slug: item.slug,
            title: item.title,
            summary: item.summary,
            content: item.content,
            authorId: editor.id,
            thumbnail: item.thumbnail,
            status: 'PUBLISHED',
            publishedAt: new Date(item.sourceDate + 'T00:00:00+07:00'),
            sources: { create: item.sources },
          },
        });
      }
      const after = await counts(tx);
      assert.deepEqual(after, before);
      await tx.newsReceipt.create({ data: { key } });
      return {
        before,
        after,
        published: await tx.news.count({ where: { status: 'PUBLISHED' } }),
      };
    },
    { isolationLevel: 'RepeatableRead', timeout: 60000 },
  );
  console.log('NEWS_RELEASE', JSON.stringify(result));
} finally {
  await db.$disconnect();
}
