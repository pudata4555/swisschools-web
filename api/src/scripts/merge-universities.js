/**
 * Merge near-duplicate university records.
 *
 *   npm run merge-universities              # report only
 *   npm run merge-universities -- --apply   # do it
 *
 * The catalogue carries the same institution under more than one spelling,
 * because the legacy course rows name universities differently from the
 * legacy universities list: "Geneva Busines School" beside "Geneva Business
 * School", "University of Neuchetel" beside "University of Neuchâtel".
 *
 * Candidates are found three ways, which between them catch every pair seen
 * so far: the same words in a different order, one name containing the other,
 * and names within two typos of each other. The record kept is the one with
 * the most programmes, then the most programme content, then the longest
 * name — the fuller record wins. Programmes move across; a programme whose
 * slug already exists on the keeper is left where it is and reported, never
 * silently dropped.
 *
 * The emptied record is deactivated rather than deleted, so nothing is lost
 * if a merge turns out to be wrong.
 */
import { prisma } from '../prisma.js';

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const squash = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const NOISE = new Set(['switzerland', 'swiss', 'the', 'of', 'and']);

const tokenKey = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !NOISE.has(w))
    .sort()
    .join('');

/** Levenshtein, capped — we only care whether it is small. */
function within(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (row[j] < best) best = row[j];
    }
    if (best > max) return false;
    prev = row;
  }
  return prev[b.length] <= max;
}

function related(a, b) {
  const [sa, sb] = [squash(a.name), squash(b.name)];
  if (!sa || !sb) return null;
  if (tokenKey(a.name) && tokenKey(a.name) === tokenKey(b.name)) return 'same words';
  if (sa.length >= 12 && sb.length >= 12 && (sa.includes(sb) || sb.includes(sa))) return 'one contains the other';
  if (Math.min(sa.length, sb.length) >= 10 && within(sa, sb, 2)) return 'within two typos';
  return null;
}

async function main() {
  const unis = await prisma.university.findMany({
    select: {
      id: true, name: true, slug: true, active: true,
      _count: { select: { programmes: true } },
    },
    orderBy: { id: 'asc' },
  });

  const withContent = await prisma.programme.groupBy({
    by: ['universityId'],
    where: { details: { not: null } },
    _count: { _all: true },
  });
  const contentBy = new Map(withContent.map((r) => [r.universityId, r._count._all]));
  for (const u of unis) u.content = contentBy.get(u.id) || 0;

  // Group related records together.
  const groups = [];
  const placed = new Set();
  for (const u of unis) {
    if (placed.has(u.id)) continue;
    const group = [u];
    placed.add(u.id);
    for (const v of unis) {
      if (placed.has(v.id)) continue;
      if (group.some((g) => related(g, v))) {
        group.push(v);
        placed.add(v.id);
      }
    }
    if (group.length > 1) groups.push(group);
  }

  if (!groups.length) {
    console.log('No duplicate universities found.');
    return;
  }

  console.log(APPLY ? 'Merging\n' : 'Report only — pass --apply to merge\n');
  let moved = 0;
  let retired = 0;
  const blocked = [];

  for (const group of groups) {
    const better = (a, b) =>
      b._count.programmes - a._count.programmes || b.content - a.content || b.name.length - a.name.length;
    const [keep, ...rest] = [...group].sort(better);
    const why = related(keep, rest[0]);
    console.log(`Keep  : ${keep.name} (${keep._count.programmes} programmes, ${keep.content} with content)  [${why}]`);

    for (const dup of rest) {
      console.log(`  <- ${dup.name} (${dup._count.programmes} programmes, ${dup.content} with content)`);
      const progs = await prisma.programme.findMany({
        where: { universityId: dup.id },
        select: { id: true, name: true, slug: true },
      });
      for (const p of progs) {
        const clash = await prisma.programme.findFirst({
          where: { universityId: keep.id, slug: p.slug },
          select: { id: true },
        });
        if (clash) {
          blocked.push(`${dup.name} / ${p.name}`);
          console.log(`       !! ${p.name} — the kept record already has this slug, left in place`);
          continue;
        }
        if (APPLY) await prisma.programme.update({ where: { id: p.id }, data: { universityId: keep.id } });
        moved += 1;
      }
      if (APPLY) {
        const left = await prisma.programme.count({ where: { universityId: dup.id } });
        if (left === 0) {
          // The record being retired may be the one the legacy catalogue
          // points at. Move that id to the keeper, or every existing
          // /universities/<legacy id> link would stop resolving.
          const [k, d] = await Promise.all([
            prisma.university.findUnique({ where: { id: keep.id }, select: { legacyId: true } }),
            prisma.university.findUnique({ where: { id: dup.id }, select: { legacyId: true } }),
          ]);
          if (d?.legacyId && !k?.legacyId) {
            await prisma.university.update({ where: { id: dup.id }, data: { legacyId: null } });
            await prisma.university.update({ where: { id: keep.id }, data: { legacyId: d.legacyId } });
            console.log(`       legacy id ${d.legacyId} moved to the kept record`);
          }
          await prisma.university.update({ where: { id: dup.id }, data: { active: false } });
          retired += 1;
          console.log('       retired (hidden, not deleted)');
        } else {
          console.log(`       kept active: ${left} programmes could not move`);
        }
      } else {
        retired += 1;
      }
    }
    console.log();
  }

  console.log(`${APPLY ? 'Moved' : 'Would move'} ${moved} programmes; ${APPLY ? 'retired' : 'would retire'} ${retired} records.`);
  if (blocked.length) {
    console.log(`\n${blocked.length} left in place because the kept record already has that slug:`);
    for (const b of blocked) console.log(`  - ${b}`);
  }
  if (!APPLY) console.log('\nNothing was written.');
}

main()
  .catch((err) => {
    console.error(err.message || err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
