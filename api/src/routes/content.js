import { Router } from 'express';
import { prisma } from '../prisma.js';
import { requireAuth, requireRole, trimmed, ADMINS } from '../middleware.js';

// Admin-managed content: branches, partner agencies, service pages, service
// providers, scholarships and blogs. One generic editor per collection, with
// a whitelist of fields and their types, so adding a field is one line here.

const slugify = (s) =>
  String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 170);

// type: s = short text (max), t = long text, n = integer, b = boolean, d = date, e = one of values, j = JSON text
const COLLECTIONS = {
  branches: {
    model: 'branch', order: [{ name: 'asc' }], title: 'name',
    fields: {
      name: ['s', 120, true], region: ['s', 120], description: ['t'],
      areas: ['t', 5000], isDefault: ['b'], autoAssign: ['b'], active: ['b'],
    },
    count: { users: true, leads: true },
    // Only one branch can catch the enquiries no other branch matches.
    afterSave: async (item) => {
      if (item.isDefault) await prisma.branch.updateMany({ where: { id: { not: item.id }, isDefault: true }, data: { isDefault: false } });
    },
  },
  agencies: {
    model: 'partnerAgency', order: [{ name: 'asc' }], title: 'name', slug: true,
    fields: {
      name: ['s', 160, true], contactName: ['s', 120], email: ['s', 191], phone: ['s', 40], city: ['s', 80],
      country: ['s', 80], website: ['s', 255], notes: ['t'], active: ['b'],
    },
    count: { users: true },
  },
  services: {
    model: 'servicePage', order: [{ sortOrder: 'asc' }, { title: 'asc' }], title: 'title', slug: true, public: true,
    fields: {
      title: ['s', 160, true], slug: ['s', 120], tagline: ['s', 300], intro: ['t'], includes: ['t'], steps: ['j'],
      note: ['t'], priceNote: ['s', 200], sortOrder: ['n'], active: ['b'],
    },
  },
  providers: {
    model: 'serviceProvider', order: [{ category: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }], title: 'name', slug: true, public: true,
    fields: {
      name: ['s', 160, true],
      category: ['e', ['LOAN_BANK', 'LOAN_NBFC', 'INSURANCE', 'ACCOMMODATION', 'FOREX', 'TRAVEL', 'TEST_PREP', 'BANK_ACCOUNT', 'OTHER'], true],
      description: ['t'], website: ['s', 255], logoUrl: ['s', 500], contactName: ['s', 120], email: ['s', 191],
      phone: ['s', 40], highlights: ['t'], sortOrder: ['n'], active: ['b'],
    },
    hidePublic: ['contactName', 'email', 'phone'],
  },
  scholarships: {
    model: 'scholarship', order: [{ sortOrder: 'asc' }, { name: 'asc' }], title: 'name', slug: true, public: true,
    fields: {
      name: ['s', 200, true], provider: ['s', 200, true], levels: ['s', 120], amount: ['s', 300], who: ['t'], how: ['t'],
      opensOrCloses: ['s', 300], status: ['e', ['open', 'next-round', 'rolling']], link: ['s', 500], note: ['t'],
      sortOrder: ['n'], active: ['b'],
    },
  },
  blogs: {
    model: 'blog', order: [{ publishedAt: 'desc' }, { createdAt: 'desc' }], title: 'title', slug: true, public: true,
    publicWhere: { published: true }, activeKey: 'published',
    fields: {
      title: ['s', 250, true], slug: ['s', 200], excerpt: ['t'], body: ['t', 400000], coverUrl: ['s', 500],
      author: ['s', 120], tags: ['s', 300], published: ['b'], publishedAt: ['d'],
    },
    listOmit: ['body'],
  },
};

function read(col, body, creating) {
  const data = {};
  for (const [key, [type, arg, required]] of Object.entries(col.fields)) {
    if (body[key] === undefined) {
      if (creating && required) return { error: `${key} is required.` };
      continue;
    }
    const v = body[key];
    if (type === 's') data[key] = trimmed(v, arg);
    else if (type === 't') data[key] = v == null || String(v).trim() === '' ? null : String(v).slice(0, arg || 20000);
    else if (type === 'n') data[key] = Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : 0;
    else if (type === 'b') data[key] = v === true || v === 'true' || v === 1;
    else if (type === 'd') {
      const d = v ? new Date(v) : null;
      if (d && Number.isNaN(d.getTime())) return { error: `${key} is not a valid date.` };
      data[key] = d;
    } else if (type === 'e') {
      if (!arg.includes(v)) return { error: `${key} must be one of ${arg.join(', ')}.` };
      data[key] = v;
    } else if (type === 'j') {
      if (v == null || v === '') data[key] = null;
      else {
        const text = typeof v === 'string' ? v : JSON.stringify(v);
        try { JSON.parse(text); } catch { return { error: `${key} is not valid JSON.` }; }
        data[key] = text;
      }
    }
    if (required && (data[key] === null || data[key] === '')) return { error: `${key} is required.` };
  }
  return { data };
}

async function uniqueSlug(model, base, id) {
  let slug = base || 'item';
  for (let n = 2; ; n += 1) {
    const hit = await prisma[model].findUnique({ where: { slug } });
    if (!hit || hit.id === id) return slug;
    slug = `${base}-${n}`;
  }
}

// ----------------------------------------------------------------- admin

export const adminContent = Router();
adminContent.use(requireAuth, requireRole(...ADMINS));

adminContent.get('/:collection', async (req, res) => {
  const col = COLLECTIONS[req.params.collection];
  if (!col) return res.status(404).json({ error: 'Not found.' });
  let items = await prisma[col.model].findMany({
    orderBy: col.order,
    ...(col.count ? { include: { _count: { select: col.count } } } : {}),
  });
  if (col.listOmit) items = items.map((i) => { const o = { ...i }; for (const k of col.listOmit) delete o[k]; return o; });
  res.json({ items });
});

adminContent.get('/:collection/:id', async (req, res) => {
  const col = COLLECTIONS[req.params.collection];
  if (!col) return res.status(404).json({ error: 'Not found.' });
  const item = await prisma[col.model].findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!item) return res.status(404).json({ error: 'Not found.' });
  res.json({ item });
});

adminContent.post('/:collection', async (req, res) => {
  const col = COLLECTIONS[req.params.collection];
  if (!col) return res.status(404).json({ error: 'Not found.' });
  const { data, error } = read(col, req.body || {}, true);
  if (error) return res.status(400).json({ error });
  if (col.slug) data.slug = await uniqueSlug(col.model, slugify(data.slug || data[col.title]));
  if (col.model === 'blog' && data.published && !data.publishedAt) data.publishedAt = new Date();
  try {
    const item = await prisma[col.model].create({ data });
    if (col.afterSave) await col.afterSave(item);
    res.status(201).json({ item });
  } catch (e) {
    if (e.code === 'P2002') return res.status(409).json({ error: 'An item with that name already exists.' });
    throw e;
  }
});

adminContent.patch('/:collection/:id', async (req, res) => {
  const col = COLLECTIONS[req.params.collection];
  if (!col) return res.status(404).json({ error: 'Not found.' });
  const id = Number(req.params.id) || 0;
  const current = await prisma[col.model].findUnique({ where: { id } });
  if (!current) return res.status(404).json({ error: 'Not found.' });
  const { data, error } = read(col, req.body || {}, false);
  if (error) return res.status(400).json({ error });
  if (col.slug && data.slug !== undefined) data.slug = await uniqueSlug(col.model, slugify(data.slug || current[col.title]), id);
  if (col.model === 'blog' && data.published && !current.publishedAt && !data.publishedAt) data.publishedAt = new Date();
  try {
    const item = await prisma[col.model].update({ where: { id }, data });
    if (col.afterSave) await col.afterSave(item);
    res.json({ item });
  } catch (e) {
    if (e.code === 'P2002') return res.status(409).json({ error: 'An item with that name already exists.' });
    throw e;
  }
});

adminContent.delete('/:collection/:id', async (req, res) => {
  const col = COLLECTIONS[req.params.collection];
  if (!col) return res.status(404).json({ error: 'Not found.' });
  const id = Number(req.params.id) || 0;
  const { count } = await prisma[col.model].deleteMany({ where: { id } });
  if (!count) return res.status(404).json({ error: 'Not found.' });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- public

export const publicContent = Router();

publicContent.get('/:collection', async (req, res) => {
  const col = COLLECTIONS[req.params.collection];
  if (!col || !col.public) return res.status(404).json({ error: 'Not found.' });
  const where = col.publicWhere || { active: true };
  let items = await prisma[col.model].findMany({ where, orderBy: col.order });
  items = items.map((i) => {
    const out = { ...i };
    for (const k of [...(col.hidePublic || []), ...(col.listOmit || [])]) delete out[k];
    return out;
  });
  res.set('Cache-Control', 'public, max-age=120');
  res.json({ items });
});

publicContent.get('/:collection/:slug', async (req, res) => {
  const col = COLLECTIONS[req.params.collection];
  if (!col || !col.public || !col.slug) return res.status(404).json({ error: 'Not found.' });
  const item = await prisma[col.model].findFirst({ where: { slug: String(req.params.slug).slice(0, 200), ...(col.publicWhere || { active: true }) } });
  if (!item) return res.status(404).json({ error: 'Not found.' });
  for (const k of col.hidePublic || []) delete item[k];
  res.set('Cache-Control', 'public, max-age=120');
  res.json({ item });
});

// -------------------------------------------------------------- approvals
// Edits that institutions propose to their page or programmes.

const UNI_FIELDS = ['city', 'canton', 'kind', 'website', 'imageUrl', 'logoUrl', 'ranking', 'description',
  'intlFeeBachelor', 'intlFeeMaster', 'intlFeeDoctorate', 'intlFeeMax', 'intlFeePeriod', 'feeNote'];
const PROG_FIELDS = ['name', 'level', 'fieldOfStudy', 'duration', 'studyMode', 'language', 'location', 'intakes',
  'tuitionAmount', 'tuitionCurrency', 'tuitionPeriod', 'ects', 'about', 'degreeAwarded', 'department',
  'applicationDeadline', 'details', 'active'];
export const EDITABLE = { UNIVERSITY: UNI_FIELDS, PROGRAMME: PROG_FIELDS };

export const approvals = Router();
approvals.use(requireAuth, requireRole(...ADMINS));

approvals.get('/', async (req, res) => {
  const status = ['PENDING', 'APPROVED', 'REJECTED'].includes(req.query.status) ? req.query.status : 'PENDING';
  const edits = await prisma.contentEdit.findMany({
    where: { status },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      university: { select: { id: true, name: true } },
      submittedBy: { select: { id: true, fullName: true, email: true } },
      reviewedBy: { select: { id: true, fullName: true } },
    },
  });
  // Attach the current values so the screen can show what would change.
  const out = [];
  for (const e of edits) {
    let proposed = {};
    try { proposed = JSON.parse(e.data); } catch { /* shown as empty */ }
    let current = null;
    if (e.entity === 'UNIVERSITY') current = await prisma.university.findUnique({ where: { id: e.universityId } });
    else if (e.entityId) current = await prisma.programme.findUnique({ where: { id: e.entityId } });
    const keys = Object.keys(proposed);
    out.push({
      ...e,
      proposed,
      current: current ? Object.fromEntries(keys.map((k) => [k, current[k] ?? null])) : null,
    });
  }
  res.json({ edits: out });
});

const slugifyProg = (uni, name) => slugify(`${uni}-${name}`);

approvals.post('/:id/:decision', async (req, res) => {
  const decision = req.params.decision === 'approve' ? 'APPROVED' : req.params.decision === 'reject' ? 'REJECTED' : null;
  if (!decision) return res.status(404).json({ error: 'Not found.' });
  const edit = await prisma.contentEdit.findUnique({ where: { id: Number(req.params.id) || 0 }, include: { university: true } });
  if (!edit || edit.status !== 'PENDING') return res.status(404).json({ error: 'That change is not waiting for review.' });

  if (decision === 'APPROVED') {
    let data = {};
    try { data = JSON.parse(edit.data); } catch { return res.status(400).json({ error: 'The proposed change could not be read.' }); }
    const allowed = EDITABLE[edit.entity] || [];
    const clean = Object.fromEntries(Object.entries(data).filter(([k]) => allowed.includes(k)));
    for (const k of ['intlFeeBachelor', 'intlFeeMaster', 'intlFeeDoctorate', 'intlFeeMax', 'tuitionAmount']) {
      if (k in clean) clean[k] = clean[k] === null || clean[k] === '' ? null : String(Number(clean[k]));
    }
    if ('ects' in clean) clean.ects = clean.ects === null || clean.ects === '' ? null : Math.trunc(Number(clean.ects)) || null;
    if ('details' in clean && clean.details !== null && typeof clean.details !== 'string') clean.details = JSON.stringify(clean.details);

    if (edit.entity === 'UNIVERSITY') {
      await prisma.university.update({ where: { id: edit.universityId }, data: clean });
    } else if (edit.entityId) {
      const prog = await prisma.programme.findFirst({ where: { id: edit.entityId, universityId: edit.universityId } });
      if (!prog) return res.status(404).json({ error: 'The programme no longer exists.' });
      await prisma.programme.update({ where: { id: prog.id }, data: clean });
    } else {
      if (!clean.name || !clean.level) return res.status(400).json({ error: 'A new programme needs a name and a level.' });
      const base = slugifyProg(edit.university.name, clean.name);
      let slug = base;
      for (let n = 2; await prisma.programme.findUnique({ where: { slug } }); n += 1) slug = `${base}-${n}`;
      await prisma.programme.create({ data: { ...clean, slug, universityId: edit.universityId } });
    }
  }

  const updated = await prisma.contentEdit.update({
    where: { id: edit.id },
    data: { status: decision, reviewedById: req.user.id, reviewedAt: new Date(), note: trimmed(req.body?.note, 1000) },
  });
  res.json({ edit: updated });
});
