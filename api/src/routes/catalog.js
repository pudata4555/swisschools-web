import { Router } from 'express';
import { prisma } from '../prisma.js';
import { pageArgs, trimmed } from '../middleware.js';
import { notifyNewLead } from '../notify.js';
import { routeLead } from '../lead-routing.js';
import { withFee } from '../fees.js';
import { fixName } from '../names.js';

// Public: the Switzerland-only university and programme listings, and the enquiry form.
const router = Router();

const SOURCES = ['contact', 'callback', 'counselling'];

// Free-text legacy levels ("Master", "Masters", "Master's", "Master's Degree") share one bucket.
// Mirrors normalizeLevel() in src/lib/format.ts: keep the two in step.
const LEVEL_RULES = [
  ['phd', 'Doctorate'], ['doctor', 'Doctorate'], ['mba', 'MBA'], ['master', 'Masters'],
  ['bachelor', 'Bachelor'], ['diploma', 'Diploma'], ['certificate', 'Certificate'],
  ['foundation', 'Foundation'], ['minor', 'Minor'],
];
// Column headers that ended up in the legacy level column. Not levels.
const JUNK_LEVELS = new Set([
  'duration', 'programme type', 'program type', 'n/a', 'na', '-', 'level',
  'programme', 'program', 'course', 'type',
]);
const levelBucket = (raw) => {
  const l = (raw || '').toLowerCase();
  const hit = LEVEL_RULES.find(([key]) => l.includes(key));
  if (hit) return hit[1];
  if (JUNK_LEVELS.has(l.trim())) return 'Programme';
  return raw ? raw.trim() : 'Programme';
};

// GET /api/universities
router.get('/universities', async (req, res) => {
  const universities = await prisma.university.findMany({
    where: { active: true },
    orderBy: { name: 'asc' },
    select: {
      id: true, name: true, slug: true, city: true, canton: true, kind: true,
      website: true, imageUrl: true, description: true,
      _count: { select: { programmes: { where: { active: true } } } },
    },
  });
  res.json({ universities });
});

// GET /api/universities/:slug
// A key may be the slug, the id this record has in the legacy catalogue, or
// our own numeric id, so links made before the switch keep working.
const byKey = (key) => {
  const or = [{ slug: key }, { legacyId: key }];
  if (/^\d+$/.test(key)) or.push({ id: Number(key) });
  return or;
};

router.get('/universities/:slug', async (req, res) => {
  const university = await prisma.university.findFirst({
    where: { OR: byKey(req.params.slug), active: true },
    include: {
      programmes: {
        where: { active: true },
        orderBy: [{ level: 'asc' }, { name: 'asc' }],
        select: {
          id: true, name: true, slug: true, level: true, duration: true, language: true,
          location: true, tuitionAmount: true, tuitionCurrency: true, tuitionPeriod: true,
        },
      },
    },
  });
  if (!university) return res.status(404).json({ error: 'University not found.' });
  res.json({ university });
});

// GET /api/programmes?q=&level=&language=&universityId=&maxTuition=
router.get('/programmes', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query, 24);
  const q = trimmed(req.query.q, 100);
  const levelWanted = trimmed(req.query.level, 40);
  const level = levelWanted === 'Master' ? 'Masters' : levelWanted; // old links
  const language = trimmed(req.query.language, 80);
  const universityId = Number(req.query.universityId) || null;
  const maxTuition = Number(req.query.maxTuition) || null;

  // Every raw level value that falls in the requested bucket, so "Masters" finds "Master's Degree" rows too.
  const levelRows = await prisma.programme.groupBy({ by: ['level'], where: { active: true }, _count: { _all: true } });
  const rawInBucket = (bucket) => levelRows.filter((r) => r.level != null && levelBucket(r.level) === bucket).map((r) => r.level);

  const where = {
    active: true,
    university: { active: true },
    ...(level ? { level: { in: rawInBucket(level) } } : {}),
    ...(language ? { language: { contains: language } } : {}),
    ...(universityId ? { universityId } : {}),
    ...(maxTuition ? { tuitionAmount: { lte: maxTuition } } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { fieldOfStudy: { contains: q } },
            { university: { name: { contains: q } } },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.programme.count({ where }),
    prisma.programme.findMany({
      where,
      orderBy: [{ name: 'asc' }],
      skip,
      take,
      select: {
        id: true, name: true, slug: true, level: true, duration: true, language: true,
        location: true, tuitionAmount: true, tuitionCurrency: true, tuitionPeriod: true,
        university: { select: { id: true, name: true, slug: true, city: true, imageUrl: true } },
      },
    }),
  ]);

  // Counts per bucket, so the level list shows "Masters" once, with every variant included.
  const buckets = new Map();
  for (const r of levelRows) {
    if (r.level == null) continue;
    const b = levelBucket(r.level);
    buckets.set(b, (buckets.get(b) || 0) + r._count._all);
  }
  const levels = [...buckets.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([bucket, count]) => ({ level: bucket, count }));

  res.json({
    items,
    meta: { total, page, perPage },
    filters: { levels },
  });
});

// GET /api/programmes/:slug
router.get('/programmes/:slug', async (req, res) => {
  const programme = await prisma.programme.findFirst({
    where: { OR: byKey(req.params.slug), active: true },
    include: {
      university: { select: { id: true, name: true, slug: true, city: true, canton: true, imageUrl: true, website: true, intlFeeBachelor: true, intlFeeMaster: true, intlFeeDoctorate: true, intlFeeMax: true, intlFeePeriod: true } },
    },
  });
  if (!programme) return res.status(404).json({ error: 'Programme not found.' });
  res.json({ programme: { ...withFee(programme, programme.details), name: fixName(programme.name) } });
});

// POST /api/enquiries  { name, email, phone?, country?, city?, message?, source? }
router.post('/enquiries', async (req, res) => {
  const name = trimmed(req.body?.name, 120);
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!name) return res.status(400).json({ error: 'Enter your name.' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });

  const source = SOURCES.includes(String(req.body?.source)) ? String(req.body.source) : 'contact';

  // Light flood guard: the same address cannot file many enquiries in a minute.
  const recent = await prisma.enquiry.count({
    where: { email, createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (recent >= 3) return res.status(429).json({ error: 'We already have your message. A counsellor will be in touch.' });

  const enquiry = await prisma.enquiry.create({
    data: {
      name,
      email,
      phone: trimmed(req.body?.phone, 40),
      country: trimmed(req.body?.country, 80),
      city: trimmed(req.body?.city, 80),
      message: trimmed(req.body?.message, 4000),
      source,
    },
    select: { id: true },
  });
  // Answer the student straight away; telling the team can take its time.
  res.status(201).json({ ok: true, message: 'Thank you. A counsellor will contact you shortly.' });
  // Route it to a branch (and a counsellor) first, so the email goes to them.
  void routeLead(enquiry.id)
    .catch((err) => console.error('[routing]', err?.message || err))
    .then(() => notifyNewLead({ enquiryId: enquiry.id }));
});


// GET /api/catalogue
// The whole active catalogue in one response: every university, every
// programme in listing shape, and the level counts. The listings and the
// course finder render the full set client-side, and paging 800-odd rows a
// hundred at a time would be slower and no cheaper. Cached for five minutes.
router.get('/catalogue', async (_req, res) => {
  const [universities, programmes, levelRows] = await Promise.all([
    prisma.university.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      select: {
        id: true, name: true, slug: true, legacyId: true, city: true, canton: true,
        kind: true, website: true, imageUrl: true, description: true,
        _count: { select: { programmes: { where: { active: true } } } },
      },
    }),
    prisma.programme.findMany({
      where: { active: true, university: { active: true } },
      orderBy: [{ name: 'asc' }],
      select: {
        id: true, name: true, slug: true, legacyId: true, level: true,
        fieldOfStudy: true, duration: true, studyMode: true, language: true,
        location: true, intakes: true, ects: true, degreeAwarded: true,
        tuitionAmount: true, tuitionCurrency: true, tuitionPeriod: true, details: true,
        university: { select: { id: true, name: true, slug: true, legacyId: true, imageUrl: true, intlFeeBachelor: true, intlFeeMaster: true, intlFeeDoctorate: true, intlFeeMax: true, intlFeePeriod: true } },
      },
    }),
    prisma.programme.groupBy({ by: ['level'], where: { active: true }, _count: { _all: true } }),
  ]);

  const buckets = new Map();
  for (const r of levelRows) {
    if (r.level == null) continue;
    const b = levelBucket(r.level);
    buckets.set(b, (buckets.get(b) || 0) + r._count._all);
  }
  const levels = [...buckets.entries()]
    .filter(([level]) => level !== 'Programme')
    .sort((a, b) => b[1] - a[1])
    .map(([level, count]) => ({ level, count }));

  // Fees mostly live in the programme write-ups; the listing carries the
  // figure, not the write-up itself.
  const stripFees = ({ intlFeeBachelor, intlFeeMaster, intlFeeDoctorate, intlFeeMax, intlFeePeriod, ...u }) => u;
  const listed = programmes.map(({ details, ...p }) => ({ ...withFee(p, details), name: fixName(p.name), university: stripFees(p.university) }));

  res.set('Cache-Control', 'public, max-age=300');
  res.json({
    universities,
    programmes: listed,
    levels,
    meta: { universities: universities.length, programmes: programmes.length },
  });
});


// ------------------------------------- full programme content (public)
// The public pages still read their listings from the legacy catalogue, which
// carries only a name, level and duration. This looks the same programme up
// here by university and name, and returns the full content when we hold it.
// No match is not an error: the page simply renders what it already had.
const squash = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

router.get('/programme-details', async (req, res) => {
  const name = String(req.query.name || '').slice(0, 250);
  const university = String(req.query.university || '').slice(0, 250);
  if (!name) return res.status(400).json({ error: 'name is required' });

  const wanted = squash(name);
  const wantedUni = squash(university);
  if (!wanted) return res.json({ found: false });

  const rows = await prisma.programme.findMany({
    where: { details: { not: null }, active: true },
    select: {
      id: true, name: true, slug: true, degreeAwarded: true, department: true,
      applicationDeadline: true, details: true, detailsSource: true,
      detailsUpdatedAt: true, university: { select: { name: true, slug: true } },
    },
  });

  const sameName = rows.filter((r) => squash(r.name) === wanted);
  const hit =
    (wantedUni && sameName.find((r) => squash(r.university.name) === wantedUni)) ||
    (wantedUni && sameName.find((r) => {
      const u = squash(r.university.name);
      return u.includes(wantedUni) || wantedUni.includes(u);
    })) ||
    sameName[0];

  if (!hit) {
    res.set('Cache-Control', 'public, max-age=120');
    return res.json({ found: false });
  }

  let details = null;
  try {
    details = JSON.parse(hit.details);
  } catch {
    return res.json({ found: false });
  }

  res.set('Cache-Control', 'public, max-age=120');
  res.json({
    found: true,
    programme: {
      name: fixName(hit.name),
      slug: hit.slug,
      university: hit.university.name,
      universitySlug: hit.university.slug,
      degreeAwarded: hit.degreeAwarded,
      department: hit.department,
      applicationDeadline: hit.applicationDeadline,
      source: hit.detailsSource,
      updatedAt: hit.detailsUpdatedAt,
      ...details,
    },
  });
});


// ------------------------------------------------------- site copy (public)
// Only the keys an admin has overridden. The frontend merges these over the
// defaults that ship in the code, so an empty table is a working site.
router.get('/site-text', async (_req, res) => {
  const rows = await prisma.siteText.findMany({ select: { key: true, value: true } });
  const out = {};
  for (const r of rows) out[r.key] = r.value;
  res.set('Cache-Control', 'public, max-age=30');
  res.json(out);
});

export default router;
