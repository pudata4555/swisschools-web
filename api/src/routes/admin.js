import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../prisma.js';
import { requireAuth, requireRole, pageArgs, oneOf, trimmed, publicUser } from '../middleware.js';
import { passwordProblem } from '../password.js';
import { sendMail } from '../mailer.js';
import { notifyApplicationStatus } from '../notify.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN', 'COUNSELLOR'));

const adminOnly = requireRole('ADMIN');

const APPLICATION_STATUSES = [
  'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'DOCUMENTS_REQUESTED', 'OFFER_RECEIVED',
  'OFFER_ACCEPTED', 'REJECTED', 'VISA_APPLIED', 'ENROLLED', 'WITHDRAWN',
];
const DOCUMENT_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];
const SERVICE_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const ROLES = ['STUDENT', 'COUNSELLOR', 'ADMIN'];

const slugify = (s) =>
  String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180);

// --------------------------------------------------------------- overview

// GET /api/admin/summary
router.get('/summary', async (req, res) => {
  const [students, applicationsByStatus, pendingDocuments, openServices, newEnquiries, recentApplications] =
    await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.application.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.document.count({ where: { status: 'PENDING' } }),
      prisma.serviceRequest.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      prisma.enquiry.count({ where: { handled: false } }),
      prisma.application.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 10,
        select: {
          id: true, reference: true, status: true, updatedAt: true,
          student: { select: { id: true, fullName: true, email: true } },
          programme: { select: { id: true, name: true, university: { select: { name: true } } } },
        },
      }),
    ]);

  res.json({
    counts: {
      students,
      pendingDocuments,
      openServices,
      newEnquiries,
      applications: Object.fromEntries(applicationsByStatus.map((r) => [r.status, r._count._all])),
    },
    recentApplications,
  });
});

// --------------------------------------------------------------- students

// GET /api/admin/students?q=&page=
router.get('/students', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query);
  const q = trimmed(req.query.q, 100);
  const where = {
    role: 'STUDENT',
    ...(q ? { OR: [{ fullName: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] } : {}),
  };

  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      select: {
        id: true, fullName: true, email: true, phone: true, country: true,
        emailVerified: true, active: true, createdAt: true,
        _count: { select: { applications: true, documents: true, shortlist: true } },
      },
    }),
  ]);
  res.json({ items, meta: { total, page, perPage } });
});

// GET /api/admin/students/:id
router.get('/students/:id', async (req, res) => {
  const student = await prisma.user.findFirst({
    where: { id: Number(req.params.id) || 0, role: 'STUDENT' },
    select: {
      id: true, fullName: true, email: true, phone: true, country: true,
      emailVerified: true, active: true, createdAt: true,
      applications: {
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true, reference: true, status: true, intake: true, updatedAt: true,
          programme: { select: { id: true, name: true, level: true, university: { select: { name: true } } } },
        },
      },
      documents: {
        orderBy: { createdAt: 'desc' },
        select: { id: true, kind: true, originalName: true, status: true, createdAt: true },
      },
      tasks: { orderBy: { createdAt: 'desc' }, select: { id: true, title: true, dueDate: true, done: true } },
      serviceRequests: {
        orderBy: { createdAt: 'desc' },
        select: { id: true, kind: true, status: true, details: true, createdAt: true },
      },
      shortlist: {
        select: { id: true, programme: { select: { id: true, name: true, university: { select: { name: true } } } } },
      },
    },
  });
  if (!student) return res.status(404).json({ error: 'Student not found.' });
  res.json({ student });
});

// ------------------------------------------------------------ applications

// GET /api/admin/applications?status=&q=&mine=1
router.get('/applications', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query);
  const status = oneOf(req.query.status, APPLICATION_STATUSES);
  const q = trimmed(req.query.q, 100);

  const where = {
    ...(status ? { status } : {}),
    ...(req.query.mine === '1' ? { counsellorId: req.user.id } : {}),
    ...(q
      ? {
          OR: [
            { reference: { contains: q } },
            { student: { fullName: { contains: q } } },
            { student: { email: { contains: q } } },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip,
      take,
      select: {
        id: true, reference: true, status: true, intake: true, submittedAt: true, updatedAt: true,
        student: { select: { id: true, fullName: true, email: true, country: true } },
        programme: { select: { id: true, name: true, level: true, university: { select: { id: true, name: true } } } },
        counsellor: { select: { id: true, fullName: true } },
      },
    }),
  ]);
  res.json({ items, meta: { total, page, perPage } });
});

// GET /api/admin/applications/:id
router.get('/applications/:id', async (req, res) => {
  const application = await prisma.application.findUnique({
    where: { id: Number(req.params.id) || 0 },
    include: {
      student: { select: { id: true, fullName: true, email: true, phone: true, country: true } },
      programme: { include: { university: { select: { id: true, name: true, city: true } } } },
      counsellor: { select: { id: true, fullName: true, email: true } },
      documents: { select: { id: true, kind: true, originalName: true, status: true, createdAt: true } },
      events: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, message: true, fromStatus: true, toStatus: true, createdAt: true,
          actor: { select: { id: true, fullName: true } },
        },
      },
    },
  });
  if (!application) return res.status(404).json({ error: 'Application not found.' });
  res.json({ application });
});

// PATCH /api/admin/applications/:id  { status?, counsellorId?, intake?, notes?, message? }
router.patch('/applications/:id', async (req, res) => {
  const application = await prisma.application.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!application) return res.status(404).json({ error: 'Application not found.' });

  const data = {};
  const events = [];

  if (req.body?.status !== undefined) {
    const status = oneOf(req.body.status, APPLICATION_STATUSES);
    if (!status) return res.status(400).json({ error: 'That is not a valid application status.' });
    if (status !== application.status) {
      data.status = status;
      if (['OFFER_RECEIVED', 'REJECTED', 'OFFER_ACCEPTED'].includes(status)) data.decisionAt = new Date();
      events.push({
        actorId: req.user.id,
        fromStatus: application.status,
        toStatus: status,
        message: trimmed(req.body?.message, 500) || `Status changed to ${status.replace(/_/g, ' ').toLowerCase()}.`,
      });
    }
  }

  if (req.body?.counsellorId !== undefined) {
    const counsellorId = req.body.counsellorId === null ? null : Number(req.body.counsellorId);
    if (counsellorId !== null) {
      const staff = await prisma.user.findFirst({
        where: { id: counsellorId, role: { in: ['COUNSELLOR', 'ADMIN'] }, active: true },
      });
      if (!staff) return res.status(400).json({ error: 'That counsellor was not found.' });
      events.push({ actorId: req.user.id, message: `Assigned to ${staff.fullName}.` });
    }
    data.counsellorId = counsellorId;
  }

  if (req.body?.intake !== undefined) data.intake = trimmed(req.body.intake, 60);
  if (req.body?.notes !== undefined) data.notes = trimmed(req.body.notes, 4000);

  if (Object.keys(data).length === 0 && events.length === 0) {
    return res.status(400).json({ error: 'Nothing to change.' });
  }

  const updated = await prisma.application.update({
    where: { id: application.id },
    data: { ...data, ...(events.length ? { events: { create: events } } : {}) },
    select: { id: true, reference: true, status: true, intake: true, counsellorId: true, updatedAt: true },
  });

  // Only a status change is worth an email; assignment and notes are internal.
  if (data.status) {
    void notifyApplicationStatus({
      applicationId: application.id,
      toStatus: data.status,
      note: trimmed(req.body?.message, 500) || null,
    });
  }
  res.json({ application: updated });
});

// POST /api/admin/applications/:id/notes  { message }
router.post('/applications/:id/notes', async (req, res) => {
  const message = trimmed(req.body?.message, 500);
  if (!message) return res.status(400).json({ error: 'Write a note first.' });

  const application = await prisma.application.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!application) return res.status(404).json({ error: 'Application not found.' });

  const event = await prisma.applicationEvent.create({
    data: { applicationId: application.id, actorId: req.user.id, message },
    select: { id: true, message: true, createdAt: true },
  });
  res.status(201).json({ event });
});

// -------------------------------------------------------------- documents

// GET /api/admin/documents?status=
router.get('/documents', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query);
  const status = oneOf(req.query.status, DOCUMENT_STATUSES);
  const where = status ? { status } : {};

  const [total, items] = await Promise.all([
    prisma.document.count({ where }),
    prisma.document.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      select: {
        id: true, kind: true, originalName: true, mimeType: true, sizeBytes: true,
        status: true, reviewNote: true, createdAt: true,
        student: { select: { id: true, fullName: true, email: true } },
        application: { select: { id: true, reference: true } },
      },
    }),
  ]);
  res.json({ items, meta: { total, page, perPage } });
});

// PATCH /api/admin/documents/:id  { status, reviewNote? }
router.patch('/documents/:id', async (req, res) => {
  const status = oneOf(req.body?.status, DOCUMENT_STATUSES);
  if (!status) return res.status(400).json({ error: 'Choose approved, rejected or pending.' });

  const document = await prisma.document.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!document) return res.status(404).json({ error: 'Document not found.' });

  const updated = await prisma.document.update({
    where: { id: document.id },
    data: {
      status,
      reviewNote: trimmed(req.body?.reviewNote, 500),
      reviewedById: req.user.id,
      reviewedAt: new Date(),
    },
    select: { id: true, status: true, reviewNote: true, reviewedAt: true },
  });
  res.json({ document: updated });
});

// ------------------------------------------------------------------ tasks

// POST /api/admin/tasks  { studentId, title, detail?, dueDate? }
router.post('/tasks', async (req, res) => {
  const studentId = Number(req.body?.studentId);
  const title = trimmed(req.body?.title, 200);
  if (!Number.isInteger(studentId) || !title) {
    return res.status(400).json({ error: 'Pick a student and give the task a title.' });
  }

  const student = await prisma.user.findFirst({ where: { id: studentId, role: 'STUDENT' } });
  if (!student) return res.status(404).json({ error: 'Student not found.' });

  const dueDate = req.body?.dueDate ? new Date(req.body.dueDate) : null;
  if (dueDate && Number.isNaN(dueDate.getTime())) return res.status(400).json({ error: 'That due date is not valid.' });

  const task = await prisma.task.create({
    data: { studentId, createdById: req.user.id, title, detail: trimmed(req.body?.detail, 1000), dueDate },
    select: { id: true, title: true, detail: true, dueDate: true, done: true, createdAt: true },
  });
  res.status(201).json({ task });
});

// DELETE /api/admin/tasks/:id
router.delete('/tasks/:id', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const { count } = await prisma.task.deleteMany({ where: { id } });
  if (!count) return res.status(404).json({ error: 'Task not found.' });
  res.json({ ok: true });
});

// -------------------------------------------------------- service requests

// GET /api/admin/services?status=
router.get('/services', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query);
  const status = oneOf(req.query.status, SERVICE_STATUSES);
  const where = status ? { status } : {};

  const [total, items] = await Promise.all([
    prisma.serviceRequest.count({ where }),
    prisma.serviceRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      select: {
        id: true, kind: true, details: true, status: true, response: true, createdAt: true, updatedAt: true,
        student: { select: { id: true, fullName: true, email: true, phone: true } },
        assignedTo: { select: { id: true, fullName: true } },
      },
    }),
  ]);
  res.json({ items, meta: { total, page, perPage } });
});

// PATCH /api/admin/services/:id  { status?, response?, assignedToId? }
router.patch('/services/:id', async (req, res) => {
  const request = await prisma.serviceRequest.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!request) return res.status(404).json({ error: 'Request not found.' });

  const data = {};
  if (req.body?.status !== undefined) {
    const status = oneOf(req.body.status, SERVICE_STATUSES);
    if (!status) return res.status(400).json({ error: 'That is not a valid status.' });
    data.status = status;
  }
  if (req.body?.response !== undefined) data.response = trimmed(req.body.response, 4000);
  if (req.body?.assignedToId !== undefined) {
    data.assignedToId = req.body.assignedToId === null ? null : Number(req.body.assignedToId) || null;
  }
  if (Object.keys(data).length === 0) return res.status(400).json({ error: 'Nothing to change.' });

  const updated = await prisma.serviceRequest.update({
    where: { id: request.id },
    data,
    select: { id: true, status: true, response: true, assignedToId: true, updatedAt: true },
  });
  res.json({ request: updated });
});

// --------------------------------------------------------------- enquiries

// GET /api/admin/enquiries?handled=0

// ------------------------------------------------------------------ reports

// GET /api/admin/reports?days=90
// The four questions the team actually asks: where leads come from, how many
// get through each stage, who is carrying what, and how applications end.
router.get('/reports', async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 90, 7), 365);
  const since = new Date(Date.now() - days * 86400000);
  const window = { gte: since };

  const [
    leadsByStage, leadsBySource, leadsTotal, leadsWon, leadsLost,
    appsByStatus, appsTotal, newStudents,
    leadsByOwner, appsByCounsellor, staff,
    overdue, docsPending,
  ] = await Promise.all([
    prisma.enquiry.groupBy({ by: ['stage'], where: { createdAt: window }, _count: { _all: true } }),
    prisma.enquiry.groupBy({ by: ['source'], where: { createdAt: window }, _count: { _all: true } }),
    prisma.enquiry.count({ where: { createdAt: window } }),
    prisma.enquiry.count({ where: { createdAt: window, stage: 'WON' } }),
    prisma.enquiry.count({ where: { createdAt: window, stage: 'LOST' } }),
    prisma.application.groupBy({ by: ['status'], where: { createdAt: window }, _count: { _all: true } }),
    prisma.application.count({ where: { createdAt: window } }),
    prisma.user.count({ where: { role: 'STUDENT', createdAt: window } }),
    prisma.enquiry.groupBy({ by: ['ownerId'], where: { stage: { in: OPEN_STAGES } }, _count: { _all: true } }),
    prisma.application.groupBy({
      by: ['counsellorId'],
      where: { status: { notIn: ['ENROLLED', 'REJECTED', 'WITHDRAWN'] } },
      _count: { _all: true },
    }),
    prisma.user.findMany({
      where: { role: { in: ['COUNSELLOR', 'ADMIN'] }, active: true },
      select: { id: true, fullName: true },
      orderBy: { fullName: 'asc' },
    }),
    prisma.enquiry.count({ where: { stage: { in: OPEN_STAGES }, nextActionAt: { lte: new Date() } } }),
    prisma.document.count({ where: { status: 'PENDING' } }),
  ]);

  const tally = (rows, key) => {
    const out = {};
    for (const r of rows) out[r[key] ?? 'none'] = r._count._all;
    return out;
  };

  // Counsellor load, leads and applications side by side, so an unbalanced
  // queue is visible rather than inferred.
  const leadLoad = tally(leadsByOwner, 'ownerId');
  const appLoad = tally(appsByCounsellor, 'counsellorId');
  const byPerson = staff.map((p) => ({
    id: p.id,
    fullName: p.fullName,
    openLeads: leadLoad[p.id] ?? 0,
    openApplications: appLoad[p.id] ?? 0,
  }));
  byPerson.push({
    id: null,
    fullName: 'Unassigned',
    openLeads: leadLoad.none ?? 0,
    openApplications: appLoad.none ?? 0,
  });

  const decided = leadsWon + leadsLost;

  res.json({
    days,
    since,
    leads: {
      total: leadsTotal,
      won: leadsWon,
      lost: leadsLost,
      // Of the leads that reached a decision, how many came good.
      conversion: decided ? Math.round((leadsWon / decided) * 1000) / 10 : null,
      byStage: tally(leadsByStage, 'stage'),
      bySource: tally(leadsBySource, 'source'),
    },
    applications: { total: appsTotal, byStatus: tally(appsByStatus, 'status') },
    students: { joined: newStudents },
    workload: byPerson,
    attention: { overdueLeads: overdue, documentsPending: docsPending },
  });
});

// ------------------------------------------------------- communication log

const CHANNELS = ['EMAIL', 'WHATSAPP', 'CALL', 'SMS', 'NOTE'];

const messageCard = {
  id: true, channel: true, direction: true, subject: true, body: true,
  failed: true, failReason: true, createdAt: true,
  sentBy: { select: { id: true, fullName: true } },
};

/** Fills {{name}} and {{firstName}} so a template reads like it was written. */
function fillTemplate(text, person) {
  const name = person?.fullName || person?.name || '';
  return String(text ?? '')
    .replace(/\{\{\s*name\s*\}\}/gi, name)
    .replace(/\{\{\s*firstName\s*\}\}/gi, name.split(' ')[0] || name);
}

// GET /api/admin/messages?studentId= | ?enquiryId=
router.get('/messages', async (req, res) => {
  const studentId = Number(req.query.studentId) || null;
  const enquiryId = Number(req.query.enquiryId) || null;
  if (!studentId && !enquiryId) return res.status(400).json({ error: 'Pass a student or a lead.' });

  const messages = await prisma.message.findMany({
    where: studentId ? { studentId } : { enquiryId },
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: messageCard,
  });
  res.json({ messages });
});

// POST /api/admin/messages
// Records a message, and for EMAIL actually sends it first. A send that fails
// is still recorded, marked failed with the reason — losing the record of an
// attempt is worse than the attempt failing.
router.post('/messages', async (req, res) => {
  const body = req.body ?? {};
  const channel = oneOf(body.channel, CHANNELS) || 'NOTE';
  const direction = body.direction === 'IN' ? 'IN' : 'OUT';
  const studentId = Number(body.studentId) || null;
  const enquiryId = Number(body.enquiryId) || null;
  const text = trimmed(body.body);
  const subject = trimmed(body.subject)?.slice(0, 200) ?? null;

  if (!studentId && !enquiryId) return res.status(400).json({ error: 'Pass a student or a lead.' });
  if (!text) return res.status(400).json({ error: 'The message cannot be empty.' });

  const person = studentId
    ? await prisma.user.findUnique({ where: { id: studentId }, select: { id: true, fullName: true, email: true } })
    : await prisma.enquiry.findUnique({ where: { id: enquiryId }, select: { id: true, name: true, email: true } });
  if (!person) return res.status(404).json({ error: 'That person was not found.' });

  const filledBody = fillTemplate(text, person);
  const filledSubject = subject ? fillTemplate(subject, person) : null;

  let failed = false;
  let failReason = null;
  if (channel === 'EMAIL' && direction === 'OUT') {
    if (!person.email) {
      failed = true;
      failReason = 'No email address on file.';
    } else {
      try {
        await sendMail({ to: person.email, subject: filledSubject || 'SwisSchools', text: filledBody });
      } catch (err) {
        failed = true;
        failReason = String(err?.message || err).slice(0, 300);
      }
    }
  }

  const message = await prisma.message.create({
    data: {
      studentId, enquiryId, channel, direction,
      subject: filledSubject, body: filledBody,
      failed, failReason, sentById: req.user.id,
    },
    select: messageCard,
  });

  // Talking to a lead is itself progress worth recording on the lead.
  if (enquiryId) {
    await prisma.leadEvent.create({
      data: {
        enquiryId,
        actorId: req.user.id,
        kind: 'contacted',
        detail: `${channel.toLowerCase()}${failed ? ' (failed)' : ''}`,
      },
    });
    await prisma.enquiry.updateMany({
      where: { id: enquiryId, stage: 'NEW' },
      data: { stage: 'CONTACTED' },
    });
  }

  res.status(201).json({ message, failed, failReason });
});

// ----------------------------------------------------------------- templates

router.get('/templates', async (_req, res) => {
  const templates = await prisma.messageTemplate.findMany({
    where: { active: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, channel: true, subject: true, body: true },
  });
  res.json({ templates });
});

router.post('/templates', adminOnly, async (req, res) => {
  const body = req.body ?? {};
  const name = trimmed(body.name);
  const text = trimmed(body.body);
  if (!name || !text) return res.status(400).json({ error: 'A template needs a name and a body.' });
  const template = await prisma.messageTemplate.create({
    data: {
      name: name.slice(0, 120),
      channel: oneOf(body.channel, CHANNELS) || 'EMAIL',
      subject: trimmed(body.subject)?.slice(0, 200) ?? null,
      body: text,
    },
    select: { id: true, name: true, channel: true, subject: true, body: true },
  });
  res.status(201).json({ template });
});

router.patch('/templates/:id', adminOnly, async (req, res) => {
  const id = Number(req.params.id) || 0;
  const body = req.body ?? {};
  const data = {};
  if (body.name !== undefined) data.name = trimmed(body.name)?.slice(0, 120);
  if (body.subject !== undefined) data.subject = trimmed(body.subject)?.slice(0, 200) ?? null;
  if (body.body !== undefined) data.body = trimmed(body.body);
  if (body.channel !== undefined) data.channel = oneOf(body.channel, CHANNELS) || undefined;
  if (body.active !== undefined) data.active = body.active !== false;
  const { count } = await prisma.messageTemplate.updateMany({ where: { id }, data });
  if (!count) return res.status(404).json({ error: 'Template not found.' });
  res.json({ ok: true });
});

// GET /api/admin/counsellors
// Just the names, for assignment. /staff is admin-only because it carries
// emails and roles; a counsellor still needs to hand a lead to a colleague.
router.get('/counsellors', async (_req, res) => {
  const people = await prisma.user.findMany({
    where: { role: { in: ['COUNSELLOR', 'ADMIN'] }, active: true },
    orderBy: { fullName: 'asc' },
    select: { id: true, fullName: true },
  });
  res.json({ people });
});

const LEAD_STAGES = ['NEW', 'CONTACTED', 'QUALIFIED', 'COUNSELLING', 'APPLYING', 'WON', 'LOST'];
const OPEN_STAGES = ['NEW', 'CONTACTED', 'QUALIFIED', 'COUNSELLING', 'APPLYING'];

const leadCard = {
  id: true, name: true, email: true, phone: true, country: true, message: true,
  source: true, handled: true, stage: true, nextActionAt: true, nextAction: true,
  lostReason: true, createdAt: true, updatedAt: true,
  owner: { select: { id: true, fullName: true } },
  student: { select: { id: true, fullName: true, email: true } },
};

// GET /api/admin/enquiries
// The pipeline. Filterable by stage, owner and whether the next action is due,
// because those are the three questions a counsellor opens this page to answer.
router.get('/enquiries', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query);
  const where = {};

  if (req.query.stage && LEAD_STAGES.includes(req.query.stage)) where.stage = req.query.stage;
  else if (req.query.open === '1') where.stage = { in: OPEN_STAGES };
  if (req.query.handled !== undefined) where.handled = req.query.handled === '1';

  if (req.query.ownerId === 'none') where.ownerId = null;
  else if (req.query.ownerId) where.ownerId = Number(req.query.ownerId) || 0;

  if (req.query.due === '1') where.nextActionAt = { lte: new Date() };

  const q = trimmed(req.query.q);
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { email: { contains: q } },
      { phone: { contains: q } },
    ];
  }

  const [total, items, byStage] = await Promise.all([
    prisma.enquiry.count({ where }),
    prisma.enquiry.findMany({
      where,
      // Oldest next action first: what is overdue should surface, and a lead
      // with no date set should not bury one that has one.
      orderBy: [{ nextActionAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
      skip,
      take,
      select: leadCard,
    }),
    prisma.enquiry.groupBy({ by: ['stage'], _count: { _all: true } }),
  ]);

  const counts = Object.fromEntries(LEAD_STAGES.map((st) => [st, 0]));
  for (const row of byStage) counts[row.stage] = row._count._all;

  res.json({ items, counts, meta: { total, page, perPage } });
});

// GET /api/admin/enquiries/:id
router.get('/enquiries/:id', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const lead = await prisma.enquiry.findUnique({
    where: { id },
    select: {
      ...leadCard,
      events: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, kind: true, detail: true, createdAt: true,
          actor: { select: { id: true, fullName: true } },
        },
      },
    },
  });
  if (!lead) return res.status(404).json({ error: 'Lead not found.' });
  res.json({ lead });
});

// PATCH /api/admin/enquiries/:id
// Moving a lead on, assigning it, or setting the next action. Every change
// writes an event, so the next person to open it can see what was done.
router.patch('/enquiries/:id', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const before = await prisma.enquiry.findUnique({
    where: { id },
    select: { id: true, stage: true, ownerId: true, owner: { select: { fullName: true } } },
  });
  if (!before) return res.status(404).json({ error: 'Lead not found.' });

  const data = {};
  const events = [];
  const body = req.body ?? {};

  if (body.stage !== undefined) {
    if (!LEAD_STAGES.includes(body.stage)) return res.status(400).json({ error: 'Unknown stage.' });
    if (body.stage !== before.stage) {
      data.stage = body.stage;
      // A lead that reaches an end state is no longer outstanding.
      if (body.stage === 'WON' || body.stage === 'LOST') data.handled = true;
      events.push({ kind: 'stage', detail: `${before.stage} to ${body.stage}` });
    }
  }

  if (body.ownerId !== undefined) {
    const ownerId = body.ownerId === null || body.ownerId === '' ? null : Number(body.ownerId) || 0;
    if (ownerId !== null) {
      const owner = await prisma.user.findFirst({
        where: { id: ownerId, role: { in: ['COUNSELLOR', 'ADMIN'] }, active: true },
        select: { id: true, fullName: true },
      });
      if (!owner) return res.status(400).json({ error: 'That counsellor was not found.' });
      if (ownerId !== before.ownerId) events.push({ kind: 'assigned', detail: `to ${owner.fullName}` });
    } else if (before.ownerId !== null) {
      events.push({ kind: 'assigned', detail: 'unassigned' });
    }
    data.ownerId = ownerId;
  }

  if (body.nextActionAt !== undefined) {
    const when = body.nextActionAt ? new Date(body.nextActionAt) : null;
    if (when && Number.isNaN(when.getTime())) return res.status(400).json({ error: 'That date could not be read.' });
    data.nextActionAt = when;
  }
  if (body.nextAction !== undefined) data.nextAction = trimmed(body.nextAction)?.slice(0, 200) ?? null;
  if (body.lostReason !== undefined) data.lostReason = trimmed(body.lostReason)?.slice(0, 200) ?? null;
  if (body.handled !== undefined) data.handled = body.handled !== false;

  const note = trimmed(body.note);
  if (note) events.push({ kind: 'note', detail: note.slice(0, 2000) });

  if (!Object.keys(data).length && !events.length) return res.json({ ok: true, unchanged: true });

  const lead = await prisma.enquiry.update({ where: { id }, data, select: leadCard });
  if (events.length) {
    await prisma.leadEvent.createMany({
      data: events.map((e) => ({ ...e, enquiryId: id, actorId: req.user.id })),
    });
  }
  res.json({ lead });
});


// -------------------------------------------------------------- catalogue

// GET /api/admin/universities — full records, including the fields the public
// listing leaves out, so the admin screen can edit them.
router.get('/universities', async (_req, res) => {
  const universities = await prisma.university.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { programmes: true } } },
  });
  res.json({ universities });
});

// GET /api/admin/programmes — the admin listing, which unlike the public one
// includes programmes that are hidden from the site.
router.get('/programmes', async (req, res) => {
  const { page, perPage, skip, take } = pageArgs(req.query);
  const q = trimmed(req.query.q, 120);
  const where = q
    ? {
        OR: [
          { name: { contains: q } },
          { fieldOfStudy: { contains: q } },
          { university: { is: { name: { contains: q } } } },
        ],
      }
    : {};

  const [total, items] = await Promise.all([
    prisma.programme.count({ where }),
    prisma.programme.findMany({
      where,
      skip,
      take,
      orderBy: [{ university: { name: 'asc' } }, { name: 'asc' }],
      include: { university: { select: { id: true, name: true } } },
    }),
  ]);

  res.json({ items, meta: { total, page, perPage } });
});

// GET /api/admin/programmes/:id — the whole programme, for the edit form.
router.get('/programmes/:id', async (req, res) => {
  const programme = await prisma.programme.findUnique({
    where: { id: Number(req.params.id) || 0 },
    include: { university: { select: { id: true, name: true } } },
  });
  if (!programme) return res.status(404).json({ error: 'Programme not found.' });
  res.json({ programme });
});

// POST /api/admin/universities
router.post('/universities', adminOnly, async (req, res) => {
  const name = trimmed(req.body?.name, 180);
  if (!name) return res.status(400).json({ error: 'Give the university a name.' });
  if (await prisma.university.findUnique({ where: { name } })) {
    return res.status(409).json({ error: 'A university with that name already exists.' });
  }

  const university = await prisma.university.create({
    data: {
      name,
      slug: slugify(name),
      city: trimmed(req.body?.city, 80),
      canton: trimmed(req.body?.canton, 80),
      kind: trimmed(req.body?.kind, 80),
      website: trimmed(req.body?.website, 255),
      imageUrl: trimmed(req.body?.imageUrl, 500),
      description: trimmed(req.body?.description, 20000),
    },
  });
  res.status(201).json({ university });
});

// PATCH /api/admin/universities/:id
router.patch('/universities/:id', adminOnly, async (req, res) => {
  const university = await prisma.university.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!university) return res.status(404).json({ error: 'University not found.' });

  const data = {};
  for (const [key, max] of [['city', 80], ['canton', 80], ['kind', 80], ['website', 255], ['imageUrl', 500], ['description', 20000]]) {
    if (req.body?.[key] !== undefined) data[key] = trimmed(req.body[key], max);
  }
  if (req.body?.name !== undefined) {
    const name = trimmed(req.body.name, 180);
    if (!name) return res.status(400).json({ error: 'Give the university a name.' });
    data.name = name;
    data.slug = slugify(name);
  }
  if (req.body?.active !== undefined) data.active = req.body.active !== false;
  if (Object.keys(data).length === 0) return res.status(400).json({ error: 'Nothing to change.' });

  const updated = await prisma.university.update({ where: { id: university.id }, data });
  res.json({ university: updated });
});

// POST /api/admin/programmes
router.post('/programmes', adminOnly, async (req, res) => {
  const universityId = Number(req.body?.universityId);
  const name = trimmed(req.body?.name, 250);
  const level = trimmed(req.body?.level, 40);
  if (!Number.isInteger(universityId) || !name || !level) {
    return res.status(400).json({ error: 'A programme needs a university, a name and a level.' });
  }

  const university = await prisma.university.findUnique({ where: { id: universityId } });
  if (!university) return res.status(404).json({ error: 'University not found.' });

  const base = slugify(`${university.name}-${name}`);
  let slug = base;
  for (let n = 2; await prisma.programme.findUnique({ where: { slug } }); n += 1) slug = `${base}-${n}`;

  const programme = await prisma.programme.create({
    data: {
      universityId,
      name,
      slug,
      level,
      fieldOfStudy: trimmed(req.body?.fieldOfStudy, 120),
      duration: trimmed(req.body?.duration, 60),
      studyMode: trimmed(req.body?.studyMode, 60),
      language: trimmed(req.body?.language, 80),
      location: trimmed(req.body?.location, 120),
      intakes: trimmed(req.body?.intakes, 200),
      tuitionAmount: req.body?.tuitionAmount == null ? null : String(req.body.tuitionAmount),
      tuitionCurrency: trimmed(req.body?.tuitionCurrency, 8),
      tuitionPeriod: trimmed(req.body?.tuitionPeriod, 40),
      ects: Number.isInteger(Number(req.body?.ects)) ? Number(req.body.ects) : null,
      about: trimmed(req.body?.about, 20000),
    },
  });
  res.status(201).json({ programme });
});

// PATCH /api/admin/programmes/:id
router.patch('/programmes/:id', adminOnly, async (req, res) => {
  const programme = await prisma.programme.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!programme) return res.status(404).json({ error: 'Programme not found.' });

  const data = {};
  const fields = [
    ['name', 250], ['level', 40], ['fieldOfStudy', 120], ['duration', 60], ['studyMode', 60],
    ['language', 80], ['location', 120], ['intakes', 200], ['tuitionCurrency', 8],
    ['tuitionPeriod', 40], ['about', 20000],
  ];
  for (const [key, max] of fields) {
    if (req.body?.[key] !== undefined) data[key] = trimmed(req.body[key], max);
  }
  if (req.body?.tuitionAmount !== undefined) {
    data.tuitionAmount = req.body.tuitionAmount == null ? null : String(req.body.tuitionAmount);
  }
  if (req.body?.ects !== undefined) data.ects = Number.isInteger(Number(req.body.ects)) ? Number(req.body.ects) : null;
  if (req.body?.active !== undefined) data.active = req.body.active !== false;
  if (Object.keys(data).length === 0) return res.status(400).json({ error: 'Nothing to change.' });

  const updated = await prisma.programme.update({ where: { id: programme.id }, data });
  res.json({ programme: updated });
});

// ------------------------------------------------------------------ staff

// GET /api/admin/staff
router.get('/staff', adminOnly, async (req, res) => {
  const staff = await prisma.user.findMany({
    where: { role: { in: ['COUNSELLOR', 'ADMIN'] } },
    orderBy: { fullName: 'asc' },
    select: { id: true, fullName: true, email: true, role: true, active: true, createdAt: true },
  });
  res.json({ staff });
});

// POST /api/admin/staff  { email, fullName, password, role }
router.post('/staff', adminOnly, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const fullName = trimmed(req.body?.fullName, 120);
  const role = oneOf(req.body?.role, ['COUNSELLOR', 'ADMIN']);
  const password = String(req.body?.password || '');

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (!fullName) return res.status(400).json({ error: 'Enter their full name.' });
  if (!role) return res.status(400).json({ error: 'Choose counsellor or admin.' });
  const problem = passwordProblem(password);
  if (problem) return res.status(400).json({ error: problem });
  if (await prisma.user.findUnique({ where: { email } })) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const user = await prisma.user.create({
    data: { email, fullName, role, passwordHash: await bcrypt.hash(password, 12), emailVerified: true },
  });
  res.status(201).json({ user: publicUser(user) });
});

// PATCH /api/admin/users/:id  { role?, active? }
router.patch('/users/:id', adminOnly, async (req, res) => {
  const id = Number(req.params.id) || 0;
  if (id === req.user.id) return res.status(400).json({ error: 'You cannot change your own role or access.' });

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return res.status(404).json({ error: 'Account not found.' });

  const data = {};
  if (req.body?.role !== undefined) {
    const role = oneOf(req.body.role, ROLES);
    if (!role) return res.status(400).json({ error: 'That is not a valid role.' });
    data.role = role;
  }
  if (req.body?.active !== undefined) data.active = req.body.active !== false;
  if (Object.keys(data).length === 0) return res.status(400).json({ error: 'Nothing to change.' });

  const updated = await prisma.user.update({ where: { id }, data });
  res.json({ user: publicUser(updated) });
});


// ---------------------------------------------------------------- site copy
// Admins read and write the overrides; the defaults themselves live in the
// frontend, so an empty value here means "use the shipped default".
router.get('/site-text', async (_req, res) => {
  const rows = await prisma.siteText.findMany({ orderBy: { key: 'asc' } });
  res.json({ items: rows });
});

router.put('/site-text', adminOnly, async (req, res) => {
  const entries = req.body && req.body.entries;
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
    return res.status(400).json({ error: 'Send { entries: { key: value } }.' });
  }
  const keys = Object.keys(entries);
  if (keys.length > 300) return res.status(400).json({ error: 'Too many entries in one save.' });

  const by = req.user && (req.user.fullName || req.user.email);
  let saved = 0;
  let reset = 0;

  for (const key of keys) {
    if (typeof key !== 'string' || key.length > 160) {
      return res.status(400).json({ error: `Bad key: ${String(key).slice(0, 40)}` });
    }
    const raw = entries[key];
    const value = raw == null ? '' : String(raw);
    if (value.length > 8000) {
      return res.status(400).json({ error: `Too long for ${key} (limit 8000 characters).` });
    }
    // An empty value clears the override and restores the shipped default.
    if (value.trim() === '') {
      await prisma.siteText.deleteMany({ where: { key } });
      reset += 1;
    } else {
      await prisma.siteText.upsert({
        where: { key },
        create: { key, value, updatedByName: by },
        update: { value, updatedByName: by },
      });
      saved += 1;
    }
  }

  res.json({ saved, reset });
});

export default router;
