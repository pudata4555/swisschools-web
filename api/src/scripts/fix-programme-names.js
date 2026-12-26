// Corrects programme names damaged on import: a stray "?" (a lost byte-order
// mark) in front of the name, and a title that lost its first words.
//   node src/scripts/fix-programme-names.js           reports
//   node src/scripts/fix-programme-names.js --apply   writes
import { prisma } from '../prisma.js';
import { fixName } from '../names.js';

const apply = process.argv.includes('--apply');
const rows = await prisma.programme.findMany({ select: { id: true, name: true } });
const changes = rows.map((r) => ({ ...r, next: fixName(r.name) })).filter((r) => r.next !== r.name);
for (const c of changes) console.log(`${apply ? 'fixed' : 'would fix'}: ${JSON.stringify(c.name)} -> ${JSON.stringify(c.next)}`);
if (apply) for (const c of changes) await prisma.programme.update({ where: { id: c.id }, data: { name: c.next } });
console.log(`${changes.length} name(s) ${apply ? 'corrected' : 'to correct'}.`);
await prisma.$disconnect();
