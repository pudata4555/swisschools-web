// Fills the admin-managed content from what used to be written into the site:
// the service pages, scholarships, lenders, each public university's
// international fees, and the blogs from the legacy API. Each part only runs
// when its table is empty (fees: only where unset), so it is safe to re-run.
//   node src/scripts/seed-content.js
import { readFileSync } from 'node:fs';
import { prisma } from '../prisma.js';
import { UNIVERSITY_FEES } from '../university-fees.js';

const seed = JSON.parse(readFileSync(new URL('../seed/content.json', import.meta.url), 'utf8'));
const slugify = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function services() {
  if (await prisma.servicePage.count()) return 'services: already filled';
  let i = 0;
  for (const s of seed.services) {
    await prisma.servicePage.create({
      data: {
        slug: s.slug, title: s.title, tagline: s.tagline, intro: s.intro,
        includes: (s.includes || []).join('\n'), steps: JSON.stringify(s.steps || []), note: s.note || null,
        sortOrder: (i += 10),
      },
    });
  }
  return `services: ${seed.services.length} added`;
}

async function scholarships() {
  if (await prisma.scholarship.count()) return 'scholarships: already filled';
  let i = 0;
  for (const s of seed.scholarships) {
    await prisma.scholarship.create({
      data: {
        slug: s.slug, name: s.name, provider: s.provider, levels: (s.levels || []).join(', '), amount: s.amount,
        who: s.who, how: s.how, opensOrCloses: s.opensOrCloses, status: s.status, link: s.link, note: s.note || null,
        sortOrder: (i += 10),
      },
    });
  }
  return `scholarships: ${seed.scholarships.length} added`;
}

async function providers() {
  if (await prisma.serviceProvider.count()) return 'providers: already filled';
  let i = 0;
  const rows = [
    ...seed.lenders.banks.map((name) => ({ name, category: 'LOAN_BANK' })),
    ...seed.lenders.nbfcs.map((name) => ({ name, category: 'LOAN_NBFC' })),
  ];
  for (const r of rows) await prisma.serviceProvider.create({ data: { ...r, slug: slugify(r.name), sortOrder: (i += 10) } });
  return `providers: ${rows.length} added`;
}

async function fees() {
  let n = 0;
  for (const [slug, row] of Object.entries(UNIVERSITY_FEES)) {
    const uni = await prisma.university.findUnique({ where: { slug } });
    if (!uni || uni.intlFeeBachelor != null || uni.intlFeeMaster != null || uni.intlFeeDoctorate != null) continue;
    await prisma.university.update({
      where: { id: uni.id },
      data: {
        intlFeeBachelor: row.bachelor != null ? String(row.bachelor) : null,
        intlFeeMaster: row.masters != null ? String(row.masters) : null,
        intlFeeDoctorate: row.doctorate != null ? String(row.doctorate) : null,
        intlFeeMax: row.max != null ? String(row.max) : null,
        intlFeePeriod: row.period || 'semester',
      },
    });
    n += 1;
  }
  return `fees: ${n} universities set`;
}

async function blogs() {
  if (await prisma.blog.count()) return 'blogs: already filled';
  const base = process.env.LEGACY_API_ORIGIN || 'https://api.swisschools.com';
  let list = [];
  try {
    const r = await fetch(`${base}/api/blogs?limit=100`);
    list = (await r.json()).blogs || [];
  } catch (e) {
    return `blogs: legacy API not reachable (${e.message})`;
  }
  for (const b of list) {
    let body = b.content || null;
    if (!body && b.slug) {
      try {
        const r = await fetch(`${base}/api/blogs?slug=${encodeURIComponent(b.slug)}`);
        const d = await r.json();
        body = d.blogs?.[0]?.content || null;
      } catch { /* keep the excerpt only */ }
    }
    const image = b.image && !/^https?:/.test(b.image) ? `${base}/${String(b.image).replace(/^\/+/, '')}` : b.image || null;
    await prisma.blog.create({
      data: {
        slug: b.slug || slugify(b.title), title: b.title, excerpt: b.excerpt || null, body, coverUrl: image,
        published: true, publishedAt: b.createdAt ? new Date(b.createdAt) : new Date(), legacyId: b._id ? String(b._id) : null,
      },
    });
  }
  return `blogs: ${list.length} imported`;
}

for (const step of [services, scholarships, providers, fees, blogs]) console.log(await step());
await prisma.$disconnect();
