import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';

const email = process.env.HAGL_ADMIN_ONCE?.trim();
const db = new PrismaClient();
const key = 'release:20261230:club-admin';
const snapshot = async (tx) => ({
  users: await tx.user.count(),
  orders: await tx.order.count(),
  items: await tx.orderItem.count(),
});
async function apply(tx) {
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(2026123001)`;
  if (await tx.newsReceipt.findUnique({ where: { key } })) return { alreadyApplied: true };
  const before = await snapshot(tx);
  const crest = await tx.team.updateMany({
    where: { name: 'Hoàng Anh Gia Lai', isPrimaryClub: true },
    data: { logo: 'https://haglfc.vn/images/logo/hagl.png' },
  });
  assert.equal(crest.count, 1);
  const matches = await tx.user.findMany({
    where: { email: { equals: email, mode: 'insensitive' } },
    select: { id: true, role: true, status: true },
    take: 2,
  });
  let result = 'NO_MATCH';
  if (matches.length > 1) result = 'AMBIGUOUS';
  if (matches.length === 1) {
    const [user] = matches;
    if (user.status !== 'ACTIVE') result = 'INACTIVE';
    else if (user.role === 'ADMIN') result = 'ALREADY_ADMIN';
    else {
      const changed = await tx.user.updateMany({
        where: { id: user.id, role: 'USER', status: 'ACTIVE' },
        data: { role: 'ADMIN' },
      });
      assert.equal(changed.count, 1);
      const updated = await tx.user.findUniqueOrThrow({
        where: { id: user.id }, select: { role: true },
      });
      assert.equal(updated.role, 'ADMIN');
      result = 'GRANTED';
    }
  }
  // Consume this request even on a miss so a later registration cannot inherit it.
  await tx.newsReceipt.create({ data: { key } });
  const after = await snapshot(tx);
  assert.deepEqual(after, before);
  const admins = await tx.user.count({ where: { status: 'ACTIVE', role: 'ADMIN' } });
  return { result, admins, before, after, crests: crest.count };
}
try {
  if (email) {
    const summary = await db.$transaction(apply, { isolationLevel: 'Serializable', timeout: 15000 });
    console.log('CLUB_UPDATE', JSON.stringify(summary));
  }
} catch {
  console.error('CLUB_UPDATE rolled back');
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
