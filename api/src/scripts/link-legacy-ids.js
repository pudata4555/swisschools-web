/**
 * Record each legacy catalogue id against the programme or university it
 * refers to, so that links already in the wild — /courses/<legacy id> and
 * /universities/<legacy id> — keep resolving once the public pages read from
 * this catalogue instead.
 *
 *   npm run link-legacy -- --dry
 *   npm run link-legacy
 *
 * Matching is by name, the same way the content import does it: exact first,
 * then one name containing the other, then word overlap. Programmes are only
 * ever matched within the university they belong to. Anything that cannot be
 * placed is reported and left alone — a wrong link would send a student to
 * the wrong programme, which is worse than a dead link.
 */
import { prisma } from '../prisma.js';

const argv = process.argv.slice(2);
const DRY = argv.includes('--dry');
const LEGACY = (() => {
  const i = argv.indexOf('--legacy');
  return i >= 0 && argv[i + 1] ? argv[i + 1] : 'https://api.swisschools.com';
})();

const squash = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\ufffd]/g, '')
    .replace(/[^a-z0-9]/g, '');

const STOP = new Set([
  'eth', 'epfl', 'zurich', 'zuerich', 'basel', 'bern', 'berne', 'joint', 'master',
  'masters', 'bachelor', 'bachelors', 'in', 'of', 'the', 'and', 'degree',
  'programme', 'program', 'msc', 'ma', 'ba', 'bsc', 'mba', 'science', 'arts',
  'university', 'school', 'institute',
]);

const stem = (w) => w.replace(/(ical|ally|al|ics|ies|es|s|e)$/, '');

const words = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map(stem)
    .filter(Boolean);

const overlap = (a, b) => {
  const A = new Set(a);
  const B = new Set(b);
  if (!A.size || !B.size) return 0;
  let hit = 0;
  for (const w of A) if (B.has(w)) hit += 1;
  return hit / Math.max(A.size, B.size);
};

async function fetchJSON(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

/** Pick the best row for a legacy name, or null. */
function pick(legacyName, rows, taken) {
  const key = squash(legacyName);
  const free = rows.filter((r) => !taken.has(r.id));

  let hit = free.find((r) => r.key === key);
  if (hit) return { hit, how: 'name' };

  hit = free.find((r) => r.key.length >= 12 && key.length >= 12 && (r.key.startsWith(key) || key.startsWith(r.key)));
  if (hit) return { hit, how: 'contains' };

  const w = words(legacyName);
  let best = null;
  let score = 0;
  for (const r of free) {
    const s = overlap(w, r.words);
    if (s > score) {
      score = s;
      best = r;
    }
  }
  if (best && score >= 0.6) return { hit: best, how: `overlap ${score.toFixed(2)}` };
  return null;
}

async function main() {
  console.log(DRY ? 'Dry run — nothing will be written\n' : 'Writing\n');

  // ---- universities -------------------------------------------------------
  const legacyUnis = (await fetchJSON(`${LEGACY}/api/universities?limit=500`)).universities || [];
  const unis = (await prisma.university.findMany({ select: { id: true, name: true } })).map((u) => ({
    ...u,
    key: squash(u.name),
    words: words(u.name),
  }));

  let uniLinked = 0;
  const uniMissed = [];
  const takenU = new Set();
  for (const lu of legacyUnis) {
    const name = lu.universityName || lu.name;
    const id = lu._id || lu.id;
    if (!name || !id) continue;
    const found = pick(name, unis, takenU);
    if (!found) {
      uniMissed.push(name);
      continue;
    }
    takenU.add(found.hit.id);
    if (!DRY) await prisma.university.update({ where: { id: found.hit.id }, data: { legacyId: String(id) } });
    uniLinked += 1;
  }
  console.log(`Universities: linked ${uniLinked} of ${legacyUnis.length}`);
  if (uniMissed.length) console.log(`  not placed: ${uniMissed.slice(0, 8).join(', ')}${uniMissed.length > 8 ? ', …' : ''}`);

  // ---- programmes ---------------------------------------------------------
  const legacyCourses = (await fetchJSON(`${LEGACY}/api/courses?limit=5000`)).courses || [];
  const progs = (await prisma.programme.findMany({
    select: { id: true, name: true, universityId: true, university: { select: { name: true } } },
  })).map((p) => ({ ...p, key: squash(p.name), words: words(p.name) }));

  // Index programmes by university, matched on the university's name.
  const byUni = new Map();
  for (const p of progs) {
    const k = squash(p.university.name);
    if (!byUni.has(k)) byUni.set(k, []);
    byUni.get(k).push(p);
  }
  const uniKeys = [...byUni.keys()];
  // The two catalogues order a university's words differently — "Eastern
  // Switzerland University of Applied Sciences (OST)" against "University of
  // Applied Sciences of Eastern Switzerland" — so compare the words
  // themselves, sorted, as well as the whole string.
  const NOISE = new Set(['of', 'the', 'and', 'in', 'at']);
  const wordKey = (s) =>
    String(s ?? '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\(([^)]*)\)/g, ' $1 ')
      .split(/[^a-z0-9]+/)
      .filter((w) => w && !NOISE.has(w))
      .sort()
      .join('');

  const byWords = new Map();
  for (const [k, list] of byUni) byWords.set(wordKey(k === '' ? '' : list[0].university.name), list);

  const resolveUni = (name) => {
    const k = squash(name);
    if (byUni.has(k)) return byUni.get(k);
    const w = wordKey(name);
    if (w && byWords.has(w)) return byWords.get(w);
    const near = uniKeys.find((u) => u.includes(k) || k.includes(u));
    if (near) return byUni.get(near);
    // Last resort: most of one name's words appear in the other's.
    const want = new Set(wordKey(name).length ? name.toLowerCase().split(/[^a-z0-9]+/).filter((x) => x && !NOISE.has(x)) : []);
    let best = null;
    let score = 0;
    for (const [, list] of byUni) {
      const have = new Set(list[0].university.name.toLowerCase().split(/[^a-z0-9]+/).filter((x) => x && !NOISE.has(x)));
      if (!have.size || !want.size) continue;
      let hit = 0;
      for (const x of want) if (have.has(x)) hit += 1;
      const s = hit / Math.max(want.size, have.size);
      if (s > score) {
        score = s;
        best = list;
      }
    }
    return score >= 0.7 ? best : null;
  };

  let linked = 0;
  const missed = [];
  const taken = new Set();
  for (const lc of legacyCourses) {
    const name = lc.programName || lc.name;
    const id = lc._id || lc.id;
    const uniName = lc.universityName || '';
    if (!name || !id) continue;
    const pool = resolveUni(uniName);
    if (!pool) {
      missed.push(`${name} (${uniName}) — university not found`);
      continue;
    }
    const found = pick(name, pool, taken);
    if (!found) {
      missed.push(`${name} (${uniName})`);
      continue;
    }
    taken.add(found.hit.id);
    if (!DRY) await prisma.programme.update({ where: { id: found.hit.id }, data: { legacyId: String(id) } });
    linked += 1;
  }

  console.log(`Programmes  : linked ${linked} of ${legacyCourses.length}`);
  if (missed.length) {
    console.log(`  not placed (${missed.length}), these legacy links will 404:`);
    for (const m of missed.slice(0, 15)) console.log(`    - ${m}`);
    if (missed.length > 15) console.log(`    … and ${missed.length - 15} more`);
  }
  if (DRY) console.log('\nNothing was written.');
}

main()
  .catch((err) => {
    console.error(err.message || err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
