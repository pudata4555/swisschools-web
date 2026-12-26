// Two corrections to the catalogue data:
//  1. a programme's level, where its name states a different one
//     ("Bachelor of Science in Physics" filed as Masters);
//  2. ZHAW's CHF 720 fee, recorded without a period: it is per semester.
//   node src/scripts/fix-catalogue.js           reports
//   node src/scripts/fix-catalogue.js --apply   writes
import { prisma } from '../prisma.js';
import { levelFromName, levelKey } from '../levels.js';

const apply = process.argv.includes('--apply');

const rows = await prisma.programme.findMany({ select: { id: true, name: true, level: true } });
const levels = rows
  .map((r) => ({ ...r, want: levelFromName(r.name) }))
  .filter((r) => r.want && levelKey(r.level) !== r.want);
for (const r of levels) console.log(`${apply ? 'level' : 'would set level'}: ${JSON.stringify(r.level)} -> ${r.want} | ${r.name}`);

const zhaw = await prisma.programme.findMany({
  where: { tuitionAmount: 720, tuitionPeriod: null, university: { slug: 'zhaw-zurich-university-of-applied-sciences' } },
  select: { id: true },
});
console.log(`${levels.length} level(s), ${zhaw.length} ZHAW fee period(s) ${apply ? 'corrected' : 'to correct'}.`);

if (apply) {
  for (const r of levels) await prisma.programme.update({ where: { id: r.id }, data: { level: r.want } });
  if (zhaw.length) await prisma.programme.updateMany({ where: { id: { in: zhaw.map((z) => z.id) } }, data: { tuitionPeriod: 'semester' } });
}
await prisma.$disconnect();
