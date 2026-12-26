import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../prisma.js';
import { requireAuth, requireRole, pageArgs, oneOf, trimmed } from '../middleware.js';
import { passwordProblem } from '../password.js';
import { notifyApplicationStatus, notifyDocumentUploaded } from '../notify.js';
import { EDITABLE } from './content.js';
import { receiveFile, removeQuietly, documentCard } from './documents.js';

function makeReference() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'SW-';
  for (let i = 0; i < 6; i += 1) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

const appCard = {
  id: true, reference: true, status: true, intake: true, submittedAt: true, decisionAt: true, updatedAt: true,
  programme: { select: { id: true, name: true, level: true, university: { select: { id: true, name: true } } } },
  counsellor: { select: { id: true, fullName: true } },
};

// =============================================================== partner
// A recruitment agent. Works with the students their agency registered.

export const partner = Router();
partner.use(requireAuth, requireRole('PARTNER'), (req, res, next) => {
  if (!req.user.agencyId) return res.status(403).json({ error: 'Your login is not linked to an agency yet. Ask SwisSchools to link it.' });
  next();
});

const mineStudents = (req) => ({ role: 'STUDENT', agencyId: req.user.agencyId });

partner.get('/summary', async (req, res) => {
  const [agency, students, byStatus, recent] = await Promise.all([
    prisma.partnerAgency.findUnique({ where: { id: req.user.agencyId }, select: { id: true, name: true, city: true } }),
    prisma.user.count({ where: mineStudents(req) }),
    prisma.application.groupBy({ by: ['status'], where: { student: mineStudents(req) }, _count: { _all: true } }),
    prisma.application.findMany({
      where: { student: mineStudents(req) }, orderBy: { updatedAt: 'desc' }, take: 8,
      select: { ...appCard, student: { select: { id: true, fullName: true } } },
    }),
  ]);
  res.json({ agency, students, applications: Object.fromEntries(byStatus.map((r) => [r.status, r._count._all])), recent });
});

partner.get('/students', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query);
  const q = trimmed(req.query.q, 100);
  const where = { ...mineStudents(req), ...(q ? { OR: [{ fullName: { contains: q } }, { email: { contains: q } }] } : {}) };
  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where, orderBy: { createdAt: 'desc' }, skip, take,
      select: { id: true, fullName: true, email: true, phone: true, country: true, createdAt: true, _count: { select: { applications: true, documents: true } } },
    }),
  ]);
  res.json({ items, meta: { total, page, perPage } });
});

// POST /api/partner/students  { fullName, email, phone?, password }
partner.post('/students', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const fullName = trimmed(req.body?.fullName, 120);
  const password = String(req.body?.password || '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter the student\'s email address.' });
  if (!fullName) return res.status(400).json({ error: 'Enter the student\'s full name.' });
  const problem = passwordProblem(password);
  if (problem) return res.status(400).json({ error: problem });
  if (await prisma.user.findUnique({ where: { email } })) {
    return res.status(409).json({ error: 'An account with this email already exists. Ask SwisSchools to link it to your agency.' });
  }
  const student = await prisma.user.create({
    data: {
      email, fullName, role: 'STUDENT', agencyId: req.user.agencyId,
      phone: trimmed(req.body?.phone, 40), country: trimmed(req.body?.country, 80) || 'India',
      passwordHash: await bcrypt.hash(password, 12), emailVerified: true,
    },
    select: { id: true, fullName: true, email: true },
  });
  res.status(201).json({ student });
});

partner.get('/students/:id', async (req, res) => {
  const student = await prisma.user.findFirst({
    where: { id: Number(req.params.id) || 0, ...mineStudents(req) },
    select: {
      id: true, fullName: true, email: true, phone: true, country: true, createdAt: true,
      applications: { orderBy: { updatedAt: 'desc' }, select: appCard },
      documents: { orderBy: { createdAt: 'desc' }, select: documentCard },
    },
  });
  if (!student) return res.status(404).json({ error: 'Student not found.' });
  res.json({ student });
});

// POST /api/partner/students/:id/documents  (multipart: file, kind, applicationId?)
// An agent sends a document on the student's behalf. It joins the student's
// own documents and goes to the SwisSchools team for review like any other.
partner.post('/students/:id/documents', async (req, res) => {
  const file = await receiveFile(req, res);
  if (!file) return;
  const student = await prisma.user.findFirst({
    where: { id: Number(req.params.id) || 0, ...mineStudents(req) },
    select: { id: true },
  });
  if (!student) {
    removeQuietly(file.filename);
    return res.status(404).json({ error: 'Student not found.' });
  }
  let applicationId = null;
  if (req.body?.applicationId) {
    const app = await prisma.application.findFirst({
      where: { id: Number(req.body.applicationId) || 0, studentId: student.id },
      select: { id: true },
    });
    if (!app) {
      removeQuietly(file.filename);
      return res.status(400).json({ error: 'That application was not found.' });
    }
    applicationId = app.id;
  }
  const document = await prisma.document.create({
    data: {
      studentId: student.id,
      applicationId,
      uploadedById: req.user.id,
      kind: trimmed(req.body?.kind, 60) || 'other',
      originalName: file.originalname.slice(0, 255),
      storedName: file.filename,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    },
    select: documentCard,
  });
  void notifyDocumentUploaded({ documentId: document.id });
  res.status(201).json({ document });
});

partner.get('/applications', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query);
  const where = { student: mineStudents(req) };
  const [total, items] = await Promise.all([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where, orderBy: { updatedAt: 'desc' }, skip, take,
      select: { ...appCard, student: { select: { id: true, fullName: true } } },
    }),
  ]);
  res.json({ items, meta: { total, page, perPage } });
});

// POST /api/partner/applications  { studentId, programmeId, intake? }
partner.post('/applications', async (req, res) => {
  const studentId = Number(req.body?.studentId);
  const programmeId = Number(req.body?.programmeId);
  const student = await prisma.user.findFirst({ where: { id: studentId, ...mineStudents(req) } });
  if (!student) return res.status(404).json({ error: 'Pick one of your students.' });
  const programme = await prisma.programme.findFirst({ where: { id: programmeId, active: true } });
  if (!programme) return res.status(404).json({ error: 'Pick a programme from the list.' });
  const existing = await prisma.application.findFirst({ where: { studentId, programmeId } });
  if (existing) return res.status(409).json({ error: `This student already has an application for that programme (${existing.reference}).` });

  const application = await prisma.application.create({
    data: {
      reference: makeReference(), studentId, programmeId, status: 'SUBMITTED', submittedAt: new Date(),
      intake: trimmed(req.body?.intake, 60),
      events: { create: [{ actorId: req.user.id, toStatus: 'SUBMITTED', message: `Submitted by partner ${req.user.fullName}.` }] },
    },
    select: appCard,
  });
  res.status(201).json({ application });
});

partner.get('/programmes', async (req, res) => {
  const q = trimmed(req.query.q, 100);
  if (!q || q.length < 2) return res.json({ items: [] });
  const items = await prisma.programme.findMany({
    where: { active: true, university: { active: true }, OR: [{ name: { contains: q } }, { university: { name: { contains: q } } }] },
    take: 20, orderBy: { name: 'asc' },
    select: { id: true, name: true, level: true, university: { select: { name: true } } },
  });
  res.json({ items });
});

// =========================================================== institution
// A university's own login: its page and programmes (changes go to an admin
// for approval) and the applications made to it.

export const institution = Router();
institution.use(requireAuth, requireRole('INSTITUTION'), (req, res, next) => {
  if (!req.user.universityId) return res.status(403).json({ error: 'Your login is not linked to a university yet. Ask SwisSchools to link it.' });
  next();
});

const INST_STATUSES = ['UNDER_REVIEW', 'DOCUMENTS_REQUESTED', 'OFFER_RECEIVED', 'REJECTED'];

institution.get('/profile', async (req, res) => {
  const [university, programmes, edits, byStatus] = await Promise.all([
    prisma.university.findUnique({ where: { id: req.user.universityId } }),
    prisma.programme.findMany({
      where: { universityId: req.user.universityId }, orderBy: { name: 'asc' },
      select: { id: true, name: true, level: true, language: true, duration: true, intakes: true, tuitionAmount: true, tuitionPeriod: true, active: true },
    }),
    prisma.contentEdit.findMany({
      where: { universityId: req.user.universityId }, orderBy: { createdAt: 'desc' }, take: 30,
      select: { id: true, entity: true, entityId: true, status: true, note: true, createdAt: true, reviewedAt: true, data: true },
    }),
    prisma.application.groupBy({ by: ['status'], where: { programme: { universityId: req.user.universityId }, status: { not: 'DRAFT' } }, _count: { _all: true } }),
  ]);
  res.json({ university, programmes, edits, applications: Object.fromEntries(byStatus.map((r) => [r.status, r._count._all])) });
});

institution.get('/programmes/:id', async (req, res) => {
  const programme = await prisma.programme.findFirst({ where: { id: Number(req.params.id) || 0, universityId: req.user.universityId } });
  if (!programme) return res.status(404).json({ error: 'Programme not found.' });
  res.json({ programme });
});

// POST /api/institution/edits  { entity: 'UNIVERSITY'|'PROGRAMME', entityId?, data }
institution.post('/edits', async (req, res) => {
  const entity = oneOf(req.body?.entity, ['UNIVERSITY', 'PROGRAMME']);
  if (!entity) return res.status(400).json({ error: 'Say what you are changing.' });
  let entityId = null;
  if (entity === 'PROGRAMME' && req.body?.entityId) {
    const prog = await prisma.programme.findFirst({ where: { id: Number(req.body.entityId), universityId: req.user.universityId } });
    if (!prog) return res.status(404).json({ error: 'Programme not found.' });
    entityId = prog.id;
  }
  const data = req.body?.data && typeof req.body.data === 'object' ? req.body.data : null;
  if (!data) return res.status(400).json({ error: 'Nothing to change.' });
  const clean = Object.fromEntries(Object.entries(data).filter(([k]) => EDITABLE[entity].includes(k)));
  if (!Object.keys(clean).length) return res.status(400).json({ error: 'Nothing to change.' });
  if (entity === 'PROGRAMME' && !entityId && (!clean.name || !clean.level)) {
    return res.status(400).json({ error: 'A new programme needs a name and a level.' });
  }
  const text = JSON.stringify(clean);
  if (text.length > 400000) return res.status(400).json({ error: 'That is too much content for one change.' });
  const edit = await prisma.contentEdit.create({
    data: { entity, entityId, universityId: req.user.universityId, data: text, submittedById: req.user.id },
    select: { id: true, status: true, createdAt: true },
  });
  res.status(201).json({ edit, message: 'Sent to SwisSchools for approval. It goes live once approved.' });
});

institution.get('/applications', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query);
  const status = oneOf(req.query.status, ['SUBMITTED', ...INST_STATUSES, 'OFFER_ACCEPTED', 'VISA_APPLIED', 'ENROLLED', 'WITHDRAWN']);
  const where = { programme: { universityId: req.user.universityId }, status: status || { not: 'DRAFT' } };
  const [total, items] = await Promise.all([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where, orderBy: { updatedAt: 'desc' }, skip, take,
      select: { ...appCard, student: { select: { id: true, fullName: true, email: true, country: true } } },
    }),
  ]);
  res.json({ items, meta: { total, page, perPage }, statuses: INST_STATUSES });
});

institution.get('/applications/:id', async (req, res) => {
  const application = await prisma.application.findFirst({
    where: { id: Number(req.params.id) || 0, programme: { universityId: req.user.universityId }, status: { not: 'DRAFT' } },
    select: {
      ...appCard,
      student: { select: { id: true, fullName: true, email: true, phone: true, country: true } },
      documents: { select: { id: true, kind: true, originalName: true, status: true, createdAt: true } },
      events: { orderBy: { createdAt: 'desc' }, select: { id: true, message: true, toStatus: true, createdAt: true, actor: { select: { fullName: true } } } },
    },
  });
  if (!application) return res.status(404).json({ error: 'Application not found.' });
  // The student's general documents (passport, transcripts, test scores) are
  // not tied to one application, but every university needs them.
  const general = await prisma.document.findMany({
    where: { studentId: application.student.id, applicationId: null, status: { not: 'REJECTED' } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, kind: true, originalName: true, status: true, createdAt: true },
  });
  res.json({ application: { ...application, documents: [...application.documents, ...general] } });
});

// PATCH /api/institution/applications/:id  { status, message? }
institution.patch('/applications/:id', async (req, res) => {
  const application = await prisma.application.findFirst({
    where: { id: Number(req.params.id) || 0, programme: { universityId: req.user.universityId }, status: { not: 'DRAFT' } },
  });
  if (!application) return res.status(404).json({ error: 'Application not found.' });
  const status = oneOf(req.body?.status, INST_STATUSES);
  if (!status) return res.status(400).json({ error: 'Choose under review, documents requested, offer or rejected.' });
  if (status === application.status) return res.status(400).json({ error: 'The application already has that status.' });
  const message = trimmed(req.body?.message, 500) || `Decision recorded by ${req.user.fullName}: ${status.replace(/_/g, ' ').toLowerCase()}.`;
  const updated = await prisma.application.update({
    where: { id: application.id },
    data: {
      status,
      ...(['OFFER_RECEIVED', 'REJECTED'].includes(status) ? { decisionAt: new Date() } : {}),
      events: { create: [{ actorId: req.user.id, fromStatus: application.status, toStatus: status, message }] },
    },
    select: appCard,
  });
  void notifyApplicationStatus({ applicationId: application.id, toStatus: status, note: trimmed(req.body?.message, 500) || null });
  res.json({ application: updated });
});
