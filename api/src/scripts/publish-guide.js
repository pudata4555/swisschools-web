// Publishes a guide from api/src/seed/guides/<slug>.html into the Blog table,
// which the site reads before the legacy guides. Shows what it would change;
// pass --apply to write. A copy of any body it replaces goes to ~/backups.
//
//   node src/scripts/publish-guide.js <slug> --title "..." --excerpt "..." [--apply]

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma } from '../prisma.js';

const args = process.argv.slice(2);
const slug = args[0];
const opt = (name) => { const i = args.indexOf(`--${name}`); return i > -1 ? args[i + 1] : undefined; };
const apply = args.includes('--apply');
if (!slug || slug.startsWith('--')) { console.error('Usage: publish-guide.js <slug> --title "..." --excerpt "..." [--apply]'); process.exit(1); }

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '..', 'seed', 'guides', `${slug}.html`);
const body = fs.readFileSync(file, 'utf8').trim();
const title = opt('title');
const excerpt = opt('excerpt');

const existing = await prisma.blog.findUnique({ where: { slug } });
console.log(existing ? `existing post #${existing.id}: "${existing.title}" (${existing.published ? 'published' : 'draft'}, body ${existing.body?.length ?? 0} chars)` : 'no post with this slug yet: will create one (it replaces the legacy guide at the same address)');
console.log(`new body: ${body.length} chars; title: ${title ?? '(unchanged)'}`);

if (!apply) { console.log('preview only; add --apply to publish'); await prisma.$disconnect(); process.exit(0); }

if (existing?.body) {
  const dir = path.join(os.homedir(), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, `guide-${slug}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(out, JSON.stringify(existing, null, 2));
  console.log(`saved the old version to ${out}`);
}

const data = { body, published: true, publishedAt: new Date(), ...(title ? { title } : {}), ...(excerpt ? { excerpt } : {}) };
const saved = existing
  ? await prisma.blog.update({ where: { slug }, data })
  : await prisma.blog.create({ data: { slug, title: title || slug, author: 'SwisSchools', ...data } });
console.log(`PUBLISHED post #${saved.id} at /guides/${saved.slug}`);
await prisma.$disconnect();
