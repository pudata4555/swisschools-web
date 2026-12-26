// The old top role was ADMIN. With SUPER_ADMIN above it, the existing admin
// accounts become super admins so nobody loses the power to manage admins.
//   node src/scripts/promote-admins.js           reports
//   node src/scripts/promote-admins.js --apply   writes
import { prisma } from '../prisma.js';

const apply = process.argv.includes('--apply');
const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true, email: true } });
for (const a of admins) console.log(`${apply ? 'promoted' : 'would promote'}: ${a.email}`);
if (apply && admins.length) await prisma.user.updateMany({ where: { id: { in: admins.map((a) => a.id) } }, data: { role: 'SUPER_ADMIN' } });
console.log(`${admins.length} admin account(s) ${apply ? 'are now super admins' : 'to promote'}.`);
await prisma.$disconnect();
