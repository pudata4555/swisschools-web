/**
 * Copy the catalogue from the legacy API into this database.
 *
 *   npm run import-catalogue           # add and update, leave nothing out
 *   npm run import-catalogue -- --dry  # report what would change, write nothing
 *
 * Safe to run again: universities match on name and programmes on slug, so a
 * second run updates rather than duplicates. The legacy API is only read.
 */
import { prisma } from '../prisma.js';

const SOURCE = process.env.LEGACY_API_BASE || 'https://api.swisschools.com';
const DRY = process.argv.includes('--dry');

const clean = (s) =>
  String(s ?? '')
    .replace(/�/g, '')       // encoding damage in the legacy rows
    .replace(/\s+/g, ' ')
    .trim();

/** Keys a university can be recognised by: the squashed name, the name with
 *  any bracketed part removed, and the bracketed part on its own. Course rows
 *  say "ETH Zurich" where the record says "ETH Zurich (Swiss Federal
 *  Institute of Technology)", and vice versa. */
const keysFor = (name) => {
  const lower = clean(name).toLowerCase();
  const squash = (x) => x.replace(/[^a-z0-9]/g, '');
  const out = new Set([squash(lower), squash(lower.replace(/\([^)]*\)/g, ' '))]);
  const bracketed = lower.match(/\(([^)]+)\)/);
  if (bracketed) out.add(squash(bracketed[1]));
  out.delete('');
  return [...out];
};

/** Legacy free-text fields run longer than these columns allow — a duration
 *  of "36 Months (3 Years) full-time including internship" against
 *  VarChar(60), for instance — so every string is fitted before it is saved. */
const fit = (value, max) => {
  if (value == null) return null;
  const out = String(value);
  return out.length <= max ? out : out.slice(0, max - 1).trimEnd() + '…';
};

const slugify = (s, fallback) => {
  const out = clean(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 200);
  return out || fallback;
};

// Mirrors normalizeLevel() in src/lib/format.ts and levelBucket() in catalog.js.
const LEVEL_RULES = [
  ['phd', 'Doctorate'], ['doctor', 'Doctorate'], ['mba', 'MBA'], ['master', 'Masters'],
  ['bachelor', 'Bachelor'], ['diploma', 'Diploma'], ['certificate', 'Certificate'],
  ['foundation', 'Foundation'], ['minor', 'Minor'],
];
const levelOf = (raw) => {
  const l = clean(raw).toLowerCase();
  const hit = LEVEL_RULES.find(([k]) => l.includes(k));
  return hit ? hit[1] : (clean(raw) || 'Programme');
};

async function fetchJson(path) {
  const res = await fetch(`${SOURCE}${path}`, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`${path} -> HTTP ${res.status}`);
  return res.json();
}

/** The legacy list endpoints page; pull until a short page comes back. */
async function fetchAll(path, key, pageSize = 200) {
  const out = [];
  for (let page = 1; page <= 50; page += 1) {
    const sep = path.includes('?') ? '&' : '?';
    const data = await fetchJson(`${path}${sep}page=${page}&limit=${pageSize}`);
    const batch = Array.isArray(data) ? data : (data[key] || []);
    out.push(...batch);
    if (batch.length < pageSize) break;
  }
  return out;
}

const tuitionOf = (c) => {
  const t = c.tuition || {};
  const amount = t.amount ?? (typeof c.tuitionFeePerSemester === 'number' ? c.tuitionFeePerSemester : null);
  return {
    tuitionAmount: amount == null || Number.isNaN(Number(amount)) ? null : Number(amount),
    tuitionCurrency: fit(clean(t.currency || c.currency) || null, 8),
    tuitionPeriod: fit(clean(t.period) || null, 40),
  };
};

async function main() {
  console.log(`Source: ${SOURCE}${DRY ? '  (dry run — nothing will be written)' : ''}`);

  const [universities, courses] = await Promise.all([
    fetchAll('/api/universities', 'universities'),
    fetchAll('/api/courses', 'courses'),
  ]);
  console.log(`Legacy: ${universities.length} universities, ${courses.length} programmes`);
  if (universities.length === 0) throw new Error('No universities came back — refusing to run.');

  // ----------------------------------------------------------- universities
  const idByKey = new Map();
  const remember = (name, id) => {
    for (const k of keysFor(name)) if (!idByKey.has(k)) idByKey.set(k, id);
  };
  const lookup = (name) => {
    for (const k of keysFor(name)) {
      const hit = idByKey.get(k);
      if (hit) return hit;
    }
    return null;
  };
  /** Slugs are unique, so a late-created university needs a free one. */
  const freeSlug = async (base) => {
    let slug = base;
    for (let n = 2; n < 60; n += 1) {
      const taken = await prisma.university.findUnique({ where: { slug }, select: { id: true } });
      if (!taken) return slug;
      slug = `${base}-${n}`.slice(0, 200);
    }
    return `${base}-${Date.now()}`.slice(0, 200);
  };
  let uniAdded = 0;
  let uniUpdated = 0;

  for (const u of universities) {
    const name = clean(u.universityName || u.name);
    if (!name) continue;
    const data = {
      name: fit(name, 180),
      slug: fit(slugify(u.slug || name, `university-${u._id}`), 180),
      imageUrl: fit(clean(u.universityImage || u.imageUrl) || null, 500),
      description: clean(u.description) || null, // TEXT column
      website: fit(clean(u.website) || null, 255),
      city: fit(clean(u.city) || null, 80),
      canton: fit(clean(u.canton) || null, 80),
      kind: fit(clean(u.kind || u.type) || null, 80),
    };

    const existing = await prisma.university.findFirst({ where: { name }, select: { id: true } });
    if (DRY) {
      existing ? (uniUpdated += 1) : (uniAdded += 1);
      remember(name, existing ? existing.id : -1); // -1 stands in, so the
      continue;                                    // programme pass can match
    }
    if (existing) {
      const row = await prisma.university.update({ where: { id: existing.id }, data });
      remember(name, row.id);
      uniUpdated += 1;
    } else {
      data.slug = await freeSlug(data.slug);
      const row = await prisma.university.create({ data });
      remember(name, row.id);
      uniAdded += 1;
    }
  }
  console.log(`Universities: ${uniAdded} added, ${uniUpdated} updated`);

  // -------------------------------------------------------------- programmes
  let added = 0;
  let updated = 0;
  let orphaned = 0;
  const missingUniversities = new Set();

  for (const c of courses) {
    const name = clean(c.programName || c.name);
    const uniName = clean(c.universityName);
    if (!name || !uniName) continue;

    let universityId = lookup(uniName);
    if (!universityId && !DRY) {
      // A programme naming a university the list endpoint did not return still
      // belongs somewhere, so create a minimal record for it.
      const existingByName = await prisma.university.findFirst({ where: { name: uniName }, select: { id: true } });
      const row = existingByName
        ? existingByName
        : await prisma.university.create({
            data: { name: uniName, slug: await freeSlug(slugify(uniName, `university-${c._id}`)) },
          });
      universityId = row.id;
      remember(uniName, universityId);
      if (!existingByName) missingUniversities.add(uniName);
    }
    if (!universityId) {
      orphaned += 1;
      missingUniversities.add(uniName);
      continue;
    }

    const data = {
      universityId,
      name: fit(name, 250),
      slug: fit(slugify(c.slug || `${name}-${uniName}`, `programme-${c._id}`), 280),
      level: fit(levelOf(c.levelOfStudy || c.degreeAwarded), 40),
      fieldOfStudy: fit(clean(c.fieldOfStudy) || null, 120),
      duration: fit(clean(c.duration) || null, 60),
      studyMode: fit(clean(c.studyMode) || null, 60),
      language: fit(clean(c.language) || null, 80),
      location: fit(clean(c.location) || null, 120),
      intakes: fit(Array.isArray(c.intakes) ? c.intakes.map(clean).filter(Boolean).join(', ') || null : clean(c.intakes) || null, 200),
      ects: Number.isInteger(c.ects) ? c.ects : (Number.isInteger(c.credits) ? c.credits : null),
      about: clean(c.about) || null,
      ...tuitionOf(c),
    };

    if (DRY) {
      added += 1;
      continue;
    }
    if (universityId === -1) continue; // dry run placeholder
    const existing = await prisma.programme.findUnique({ where: { slug: data.slug }, select: { id: true } });
    if (existing) {
      await prisma.programme.update({ where: { id: existing.id }, data });
      updated += 1;
    } else {
      await prisma.programme.create({ data });
      added += 1;
    }
  }

  console.log(`Programmes: ${added} added, ${updated} updated${orphaned ? `, ${orphaned} skipped with no university` : ''}`);
  if (missingUniversities.size > 0) {
    console.log(`Universities created from programme rows only: ${missingUniversities.size}`);
    for (const n of [...missingUniversities].slice(0, 10)) console.log(`  - ${n}`);
  }

  if (!DRY) {
    const [uniCount, progCount] = await Promise.all([
      prisma.university.count(),
      prisma.programme.count(),
    ]);
    console.log(`Now in the database: ${uniCount} universities, ${progCount} programmes`);
  }
}

main()
  .catch((err) => {
    console.error('Import failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
