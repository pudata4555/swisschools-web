import { Router } from 'express';
import { prisma } from '../prisma.js';
import { pageArgs, trimmed } from '../middleware.js';

// Public: the Switzerland-only university and programme listings, and the enquiry form.
const router = Router();

const SOURCES = ['contact', 'callback', 'counselling'];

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
router.get('/universities/:slug', async (req, res) => {
  const university = await prisma.university.findFirst({
    where: { slug: req.params.slug, active: true },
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
  const level = trimmed(req.query.level, 40);
  const language = trimmed(req.query.language, 80);
  const universityId = Number(req.query.universityId) || null;
  const maxTuition = Number(req.query.maxTuition) || null;

  const where = {
    active: true,
    university: { active: true },
    ...(level ? { level } : {}),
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

  const [total, items, levels] = await Promise.all([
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
    prisma.programme.groupBy({ by: ['level'], where: { active: true }, _count: { _all: true } }),
  ]);

  res.json({
    items,
    meta: { total, page, perPage },
    filters: { levels: levels.map((l) => ({ level: l.level, count: l._count._all })) },
  });
});

// GET /api/programmes/:slug
router.get('/programmes/:slug', async (req, res) => {
  const programme = await prisma.programme.findFirst({
    where: { slug: req.params.slug, active: true },
    include: {
      university: { select: { id: true, name: true, slug: true, city: true, canton: true, imageUrl: true, website: true } },
    },
  });
  if (!programme) return res.status(404).json({ error: 'Programme not found.' });
  res.json({ programme });
});

// POST /api/enquiries  { name, email, phone?, country?, message?, source? }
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

  await prisma.enquiry.create({
    data: {
      name,
      email,
      phone: trimmed(req.body?.phone, 40),
      country: trimmed(req.body?.country, 80),
      message: trimmed(req.body?.message, 4000),
      source,
    },
  });
  res.status(201).json({ ok: true, message: 'Thank you. A counsellor will contact you shortly.' });
});

export default router;
