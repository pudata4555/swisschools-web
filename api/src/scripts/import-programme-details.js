/**
 * Load full programme content (from a university document) into the catalogue.
 *
 *   npm run import-details -- --file data/eth-programmes.json --dry
 *   npm run import-details -- --file data/eth-programmes.json
 *
 * Matches each documented programme to an existing Programme row under the same
 * university, by squashed name first and then by word overlap. Nothing is created
 * unless --create is passed; unmatched records are reported, not guessed at.
 */
import fs from 'node:fs';
import path from 'node:path';
import { prisma } from '../prisma.js';

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const value = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const DRY = flag("dry");
const CREATE = flag("create");
const FILE = value("file", "data/eth-programmes.json");
const SOURCE = value("source", path.basename(FILE));

const squash = (s) =>
  (s || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const STOP = new Set([
  "eth", "zurich", "zuerich", "joint", "master", "masters", "in", "of", "the",
  "and", "degree", "programme", "program", "msc", "ma", "mba", "science", "arts",
]);

// Light stem so "agricultural" and "agriculture" meet, and plurals match.
const stem = (w) => w.replace(/(ical|ally|al|ics|ies|es|s|e)$/, "").replace(/i$/, "y");

const words = (s) =>
  (s || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map(stem)
    .filter(Boolean);

// The document's own token list was built elsewhere, so put it through the
// same sieve as the catalogue names before comparing the two.
const resieve = (list) =>
  (list || [])
    .map((w) => String(w).toLowerCase())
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

const fit = (v, max) => {
  const s = (v == null ? "" : String(v)).trim();
  if (!s) return null;
  return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
};

const ectsOf = (rec) => {
  const hay = `${rec.credits || ""} ${rec.duration || ""}`;
  const m = hay.match(/(\d{2,3})\s*ECTS/i);
  return m ? Number(m[1]) : null;
};

async function main() {
  const file = path.isAbsolute(FILE) ? FILE : path.join(process.cwd(), FILE);
  if (!fs.existsSync(file)) throw new Error(`No such file: ${file}`);
  const records = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(records) || !records.length) throw new Error("File holds no records");

  const uniName = value("university", records[0].university);
  if (!uniName) throw new Error("No university named, in the file or with --university");
  const unis = await prisma.university.findMany({
    select: { id: true, name: true, _count: { select: { programmes: true } } },
  });
  const want = squash(uniName);
  // The catalogue holds a few near-duplicate universities, one of each pair
  // usually empty. Prefer an exact name, then the record that actually holds
  // programmes, so content lands beside the rows it belongs with.
  const exact = unis.filter((u) => squash(u.name) === want);
  const loose = unis.filter((u) => {
    const s = squash(u.name);
    return s !== want && (s.includes(want) || want.includes(s));
  });
  const bySize = (a, b) => b._count.programmes - a._count.programmes;
  const uni = [...exact.sort(bySize), ...loose.sort(bySize)][0];
  if (!uni) throw new Error(`University not found: ${uniName}`);
  const alsoMatched = [...exact, ...loose].filter((u) => u.id !== uni.id);
  if (alsoMatched.length) {
    console.log(`Note       : also matches ${alsoMatched.map((u) => `${u.name} (${u._count.programmes})`).join(", ")}`);
  }

  const rows = await prisma.programme.findMany({
    where: { universityId: uni.id },
    select: { id: true, name: true, slug: true, level: true },
  });

  console.log(`University : ${uni.name} (id ${uni.id})`);
  console.log(`Catalogue  : ${rows.length} programmes`);
  console.log(`Document   : ${records.length} programmes`);
  console.log(DRY ? "Mode       : dry run, nothing written\n" : "Mode       : writing\n");

  const indexed = rows.map((r) => ({ ...r, key: squash(r.name), words: words(r.name) }));
  const taken = new Set();
  const matched = [];
  const unmatched = [];

  // pass 1: exact squashed key
  for (const rec of records) {
    let hit = null;
    for (const key of rec.matchKeys || []) {
      hit = indexed.find((r) => !taken.has(r.id) && r.key === key);
      if (hit) break;
    }
    if (hit) {
      taken.add(hit.id);
      matched.push({ rec, row: hit, how: "name" });
    } else {
      unmatched.push(rec);
    }
  }

  // pass 2: one name contains the other, e.g. "MSc Materials Science" against
  // "MSc Materials Science and Engineering"
  const afterContains = [];
  for (const rec of unmatched) {
    let hit = null;
    for (const key of rec.matchKeys || []) {
      if (key.length < 12) continue;
      hit = indexed.find(
        (r) => !taken.has(r.id) && r.key.length >= 12 &&
          (r.key.startsWith(key) || key.startsWith(r.key)),
      );
      if (hit) break;
    }
    if (hit) {
      taken.add(hit.id);
      matched.push({ rec, row: hit, how: "contains" });
    } else {
      afterContains.push(rec);
    }
  }

  // pass 3: best word overlap, needs a clear majority of shared words
  const still = [];
  for (const rec of afterContains) {
    const recWords = resieve(rec.tokens);
    let best = null;
    let score = 0;
    for (const r of indexed) {
      if (taken.has(r.id)) continue;
      const s = overlap(recWords, r.words);
      if (s > score) {
        score = s;
        best = r;
      }
    }
    if (best && score >= 0.6) {
      taken.add(best.id);
      matched.push({ rec, row: best, how: `overlap ${score.toFixed(2)}` });
    } else {
      still.push({ rec, best, score });
    }
  }

  for (const { rec, row, how } of matched) {
    const payload = { ...rec };
    delete payload.matchKeys;
    delete payload.tokens;

    const data = {
      details: JSON.stringify(payload),
      detailsSource: fit(SOURCE, 160),
      detailsUpdatedAt: new Date(),
      degreeAwarded: fit(rec.degreeAwarded, 200),
      department: fit(rec.department, 200),
      applicationDeadline: rec.applicationDeadline || null,
      about: rec.about || undefined,
      duration: fit(rec.duration, 60) || undefined,
      language: fit(rec.language, 80) || undefined,
      studyMode: fit(rec.studyMode, 60) || undefined,
      location: fit(rec.campus, 120) || undefined,
      intakes: fit(rec.intake, 200) || undefined,
    };
    const ects = ectsOf(rec);
    if (ects) data.ects = ects;
    for (const k of Object.keys(data)) if (data[k] === undefined) delete data[k];

    if (!DRY) await prisma.programme.update({ where: { id: row.id }, data });
    console.log(`  ok   ${row.name}  <-  ${rec.programmeName}  [${how}]`);
  }

  if (still.length) {
    console.log(`\nNot matched in the catalogue (${still.length}):`);
    for (const { rec, best, score } of still) {
      const near = best ? `  nearest: ${best.name} (${score.toFixed(2)})` : "";
      console.log(`  --   ${rec.programmeName}${near}`);
      if (CREATE && !DRY) {
        const base = (rec.programmeName || rec.docTitle)
          .toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
          .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 240);
        let slug = base;
        for (let n = 2; await prisma.programme.findUnique({ where: { slug } }); n += 1) slug = `${base}-${n}`;
        const payload = { ...rec };
        delete payload.matchKeys;
        delete payload.tokens;
        await prisma.programme.create({
          data: {
            universityId: uni.id,
            name: fit(rec.programmeName || rec.docTitle, 250),
            slug,
            level: "Masters",
            duration: fit(rec.duration, 60),
            language: fit(rec.language, 80),
            studyMode: fit(rec.studyMode, 60),
            location: fit(rec.campus, 120),
            intakes: fit(rec.intake, 200),
            ects: ectsOf(rec),
            about: rec.about || null,
            degreeAwarded: fit(rec.degreeAwarded, 200),
            department: fit(rec.department, 200),
            applicationDeadline: rec.applicationDeadline || null,
            details: JSON.stringify(payload),
            detailsSource: fit(SOURCE, 160),
            detailsUpdatedAt: new Date(),
          },
        });
        console.log(`       created as ${slug}`);
      }
    }
  }

  const untouched = indexed.filter((r) => !taken.has(r.id));
  if (untouched.length) {
    console.log(`\nCatalogue programmes with no document (${untouched.length}):`);
    for (const r of untouched) console.log(`  --   ${r.name}`);
  }

  console.log(`\nMatched ${matched.length} of ${records.length}.`);
  if (DRY) console.log("Dry run: nothing was written.");
}

main()
  .catch((err) => {
    console.error(err.message || err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
