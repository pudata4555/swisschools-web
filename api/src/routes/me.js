import { Router } from 'express';
import { prisma } from '../prisma.js';
import { requireAuth, pageArgs, oneOf, trimmed } from '../middleware.js';

const router = Router();
router.use(requireAuth);

const SERVICE_KINDS = ['ACCOMMODATION', 'INSURANCE', 'FOREX', 'TRAVEL', 'LOAN', 'VISA', 'OTHER'];

const programmeCard = {
  select: {
    id: true,
    name: true,
    slug: true,
    level: true,
    duration: true,
    language: true,
    location: true,
    tuitionAmount: true,
    tuitionCurrency: true,
    tuitionPeriod: true,
    university: { select: { id: true, name: true, slug: true, city: true, imageUrl: true } },
  },
};

/** A short, readable reference such as SW-7K3QD2. */
function makeReference() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) out += chars[Math.floor(Math.random() * chars.length)];
  return `SW-${out}`;
}

// ------------------------------------------------------------- overview

// GET /api/me/summary
router.get('/summary', async (req, res) => {
  const studentId = req.user.id;
  const [shortlist, applications, documents, openTasks, openServices, recent] = await Promise.all([
    prisma.shortlistItem.count({ where: { studentId } }),
    prisma.application.count({ where: { studentId } }),
    prisma.document.count({ where: { studentId } }),
    prisma.task.count({ where: { studentId, done: false } }),
    prisma.serviceRequest.count({ where: { studentId, status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    prisma.application.findMany({
      where: { studentId },
      orderBy: { updatedAt: 'desc' },
      take: 5,
      select: { id: true, reference: true, status: true, intake: true, updatedAt: true, programme: programmeCard.select },
    }),
  ]);
  res.json({ counts: { shortlist, applications, documents, openTasks, openServices }, recentApplications: recent });
});

// ------------------------------------------------------------ shortlist

// GET /api/me/shortlist
router.get('/shortlist', async (req, res) => {
  const items = await prisma.shortlistItem.findMany({
    where: { studentId: req.user.id },
    orderBy: { createdAt: 'desc' },
    select: { id: true, note: true, createdAt: true, programme: programmeCard },
  });
  res.json({ items });
});

// POST /api/me/shortlist  { programmeId, note? }
router.post('/shortlist', async (req, res) => {
  const programmeId = Number(req.body?.programmeId);
  if (!Number.isInteger(programmeId)) return res.status(400).json({ error: 'Choose a programme to save.' });

  const programme = await prisma.programme.findFirst({ where: { id: programmeId, active: true } });
  if (!programme) return res.status(404).json({ error: 'That programme is no longer listed.' });

  const item = await prisma.shortlistItem.upsert({
    where: { studentId_programmeId: { studentId: req.user.id, programmeId } },
    update: { note: trimmed(req.body?.note, 500) },
    create: { studentId: req.user.id, programmeId, note: trimmed(req.body?.note, 500) },
    select: { id: true, note: true, createdAt: true, programme: programmeCard },
  });
  res.status(201).json({ item });
});

// DELETE /api/me/shortlist/:programmeId
router.delete('/shortlist/:programmeId', async (req, res) => {
  const programmeId = Number(req.params.programmeId);
  if (!Number.isInteger(programmeId)) return res.status(400).json({ error: 'Not found.' });
  await prisma.shortlistItem.deleteMany({ where: { studentId: req.user.id, programmeId } });
  res.json({ ok: true });
});

// ---------------------------------------------------------- applications

// GET /api/me/applications
router.get('/applications', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query);
  const where = { studentId: req.user.id };
  const [total, items] = await Promise.all([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip,
      take,
      select: {
        id: true, reference: true, status: true, intake: true, submittedAt: true,
        createdAt: true, updatedAt: true,
        programme: programmeCard,
        counsellor: { select: { id: true, fullName: true } },
      },
    }),
  ]);
  res.json({ items, meta: { total, page, perPage } });
});

// GET /api/me/applications/:id
router.get('/applications/:id', async (req, res) => {
  const application = await prisma.application.findFirst({
    where: { id: Number(req.params.id) || 0, studentId: req.user.id },
    include: {
      programme: programmeCard,
      counsellor: { select: { id: true, fullName: true, email: true } },
      documents: { select: { id: true, kind: true, originalName: true, status: true, createdAt: true } },
      events: {
        orderBy: { createdAt: 'desc' },
        select: { id: true, message: true, fromStatus: true, toStatus: true, createdAt: true },
      },
    },
  });
  if (!application) return res.status(404).json({ error: 'Application not found.' });
  res.json({ application });
});

// POST /api/me/applications  { programmeId, intake?, notes? }
router.post('/applications', async (req, res) => {
  const programmeId = Number(req.body?.programmeId);
  if (!Number.isInteger(programmeId)) return res.status(400).json({ error: 'Choose a programme to apply to.' });

  const programme = await prisma.programme.findFirst({ where: { id: programmeId, active: true } });
  if (!programme) return res.status(404).json({ error: 'That programme is no longer listed.' });

  const existing = await prisma.application.findFirst({
    where: { studentId: req.user.id, programmeId, status: { notIn: ['WITHDRAWN', 'REJECTED'] } },
  });
  if (existing) {
    return res.status(409).json({ error: 'You already have an application for this programme.', reference: existing.reference });
  }

  const application = await prisma.application.create({
    data: {
      reference: makeReference(),
      studentId: req.user.id,
      programmeId,
      intake: trimmed(req.body?.intake, 60),
      notes: trimmed(req.body?.notes, 2000),
      status: 'SUBMITTED',
      submittedAt: new Date(),
      events: {
        create: { actorId: req.user.id, toStatus: 'SUBMITTED', message: 'Application started by the student.' },
      },
    },
    select: { id: true, reference: true, status: true, intake: true, createdAt: true, programme: programmeCard },
  });
  res.status(201).json({ application });
});

// POST /api/me/applications/:id/withdraw
router.post('/applications/:id/withdraw', async (req, res) => {
  const application = await prisma.application.findFirst({
    where: { id: Number(req.params.id) || 0, studentId: req.user.id },
  });
  if (!application) return res.status(404).json({ error: 'Application not found.' });
  if (['WITHDRAWN', 'ENROLLED'].includes(application.status)) {
    return res.status(409).json({ error: 'This application can no longer be withdrawn.' });
  }

  const updated = await prisma.application.update({
    where: { id: application.id },
    data: {
      status: 'WITHDRAWN',
      events: {
        create: {
          actorId: req.user.id,
          fromStatus: application.status,
          toStatus: 'WITHDRAWN',
          message: 'Withdrawn by the student.',
        },
      },
    },
    select: { id: true, reference: true, status: true },
  });
  res.json({ application: updated });
});

// ------------------------------------------------------------- documents

// GET /api/me/documents
router.get('/documents', async (req, res) => {
  const documents = await prisma.document.findMany({
    where: { studentId: req.user.id },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, kind: true, originalName: true, mimeType: true, sizeBytes: true,
      status: true, reviewNote: true, reviewedAt: true, createdAt: true,
      application: { select: { id: true, reference: true } },
    },
  });
  res.json({ documents });
});

// ----------------------------------------------------------------- tasks

// GET /api/me/tasks
router.get('/tasks', async (req, res) => {
  const tasks = await prisma.task.findMany({
    where: { studentId: req.user.id },
    orderBy: [{ done: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    select: { id: true, title: true, detail: true, dueDate: true, done: true, completedAt: true, createdAt: true },
  });
  res.json({ tasks });
});

// POST /api/me/tasks/:id/done  { done }
router.post('/tasks/:id/done', async (req, res) => {
  const task = await prisma.task.findFirst({ where: { id: Number(req.params.id) || 0, studentId: req.user.id } });
  if (!task) return res.status(404).json({ error: 'Task not found.' });

  const done = req.body?.done !== false;
  const updated = await prisma.task.update({
    where: { id: task.id },
    data: { done, completedAt: done ? new Date() : null },
    select: { id: true, done: true, completedAt: true },
  });
  res.json({ task: updated });
});

// ------------------------------------------------------- service requests

// GET /api/me/services
router.get('/services', async (req, res) => {
  const requests = await prisma.serviceRequest.findMany({
    where: { studentId: req.user.id },
    orderBy: { createdAt: 'desc' },
    select: { id: true, kind: true, details: true, status: true, response: true, createdAt: true, updatedAt: true },
  });
  res.json({ requests });
});

// POST /api/me/services  { kind, details }
router.post('/services', async (req, res) => {
  const kind = oneOf(req.body?.kind, SERVICE_KINDS);
  const details = trimmed(req.body?.details, 4000);
  if (!kind) return res.status(400).json({ error: 'Choose what kind of help you need.' });
  if (!details) return res.status(400).json({ error: 'Tell us a little about what you need.' });

  const open = await prisma.serviceRequest.count({
    where: { studentId: req.user.id, status: { in: ['OPEN', 'IN_PROGRESS'] } },
  });
  if (open >= 20) return res.status(429).json({ error: 'You have a lot of open requests. Please wait for a reply first.' });

  const request = await prisma.serviceRequest.create({
    data: { studentId: req.user.id, kind, details },
    select: { id: true, kind: true, details: true, status: true, createdAt: true },
  });
  res.status(201).json({ request });
});

export default router;
