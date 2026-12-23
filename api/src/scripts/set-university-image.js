/**
 * Point a university at a photograph.
 *
 *   npm run set-image -- --uni "ZHAW" --url /media/universities/zhaw.jpg
 *   npm run set-image -- --uni "ZHAW" --url /media/... --dry
 *   npm run set-image -- --list
 *
 * Universities are matched the same forgiving way the imports match them:
 * exact name first, then one name containing the other, so "ZHAW" finds
 * "ZHAW Zurich University of Applied Sciences" without anyone typing it out.
 * If a fragment matches more than one, it refuses and lists them rather than
 * guessing — putting a photograph on the wrong university is worse than
 * asking again.
 */
import { prisma } from '../prisma.js';

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const value = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : null;
};

const squash = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

async function main() {
  if (flag('list')) {
    const all = await prisma.university.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      select: { name: true, imageUrl: true },
    });
    for (const u of all) {
      console.log(`${u.imageUrl ? '[photo]' : '[     ]'} ${u.name}`);
    }
    const missing = all.filter((u) => !u.imageUrl).length;
    console.log(`\n${all.length - missing} of ${all.length} have a photograph.`);
    return;
  }

  const uni = value('uni');
  const url = value('url');
  if (!uni || !url) throw new Error('Pass --uni "<name or part of it>" and --url <path>');

  const all = await prisma.university.findMany({ select: { id: true, name: true, imageUrl: true } });
  const want = squash(uni);

  let matches = all.filter((u) => squash(u.name) === want);
  if (!matches.length) matches = all.filter((u) => squash(u.name).includes(want) || want.includes(squash(u.name)));

  if (!matches.length) throw new Error(`No university matched "${uni}".`);
  if (matches.length > 1) {
    console.error(`"${uni}" matches ${matches.length} universities — be more specific:`);
    for (const m of matches) console.error(`  - ${m.name}`);
    process.exitCode = 1;
    return;
  }

  const [target] = matches;
  console.log(`University : ${target.name}`);
  console.log(`Was        : ${target.imageUrl || '(no photograph)'}`);
  console.log(`Now        : ${url}`);

  if (flag('dry')) {
    console.log('\nDry run: nothing was written.');
    return;
  }

  await prisma.university.update({ where: { id: target.id }, data: { imageUrl: url } });
  console.log('\nSaved.');
}

main()
  .catch((err) => {
    console.error(err.message || err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
