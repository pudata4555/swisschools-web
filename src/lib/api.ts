import type { Blog, Course, CourseFilters, University } from "./types";
import { clean, normalizeLevel } from "./format";

/**
 * Where the public pages get their data.
 *
 * Universities and programmes come from our own catalogue (the Express/Prisma
 * API). It holds every programme we know about, including the ones the legacy
 * catalogue never had — all of Bern, EPFL's full list, the business and
 * hospitality schools — and it is what the admin edits. Guides still come from
 * the legacy API, which is the only place they live.
 *
 * The shapes differ between the two, so everything is mapped here into the
 * types the pages already use. That keeps the switch to one file.
 *
 * Programmes and universities are addressed by slug. A link made before the
 * switch used the legacy id instead; the API resolves those too, so old links
 * keep working rather than 404ing.
 */

export const LEGACY_API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || "https://api.swisschools.com";

const CATALOGUE_BASE = process.env.AUTH_API_ORIGIN || "http://127.0.0.1:4300";

type FetchOpts = { revalidate?: number };

async function getJSON<T>(base: string, path: string, opts: FetchOpts = {}): Promise<T | null> {
  try {
    const res = await fetch(`${base}${path}`, {
      next: { revalidate: opts.revalidate ?? 300 },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- shapes

type ApiUniversity = {
  id: number;
  name: string;
  slug: string;
  legacyId?: string | null;
  city?: string | null;
  canton?: string | null;
  kind?: string | null;
  website?: string | null;
  imageUrl?: string | null;
  description?: string | null;
  _count?: { programmes: number };
};

type ApiProgramme = {
  id: number;
  name: string;
  slug: string;
  legacyId?: string | null;
  level?: string | null;
  fieldOfStudy?: string | null;
  duration?: string | null;
  studyMode?: string | null;
  language?: string | null;
  location?: string | null;
  intakes?: string | null;
  ects?: number | null;
  degreeAwarded?: string | null;
  department?: string | null;
  applicationDeadline?: string | null;
  about?: string | null;
  tuitionAmount?: string | number | null;
  tuitionCurrency?: string | null;
  tuitionPeriod?: string | null;
  tuitionMax?: number | null;
  tuitionBasis?: string | null;
  university?: { id: number; name: string; slug: string; legacyId?: string | null; imageUrl?: string | null };
};

type Catalogue = {
  universities: ApiUniversity[];
  programmes: ApiProgramme[];
  levels: { level: string; count: number }[];
};

// ---------------------------------------------------------------- mapping

function toUniversity(u: ApiUniversity): University {
  return {
    _id: u.slug,
    universityName: u.name,
    universityImage: u.imageUrl ?? undefined,
    description: u.description ?? undefined,
    enabled: true,
    slug: u.slug,
  };
}

function toCourse(p: ApiProgramme): Course {
  const amount = p.tuitionAmount == null ? null : Number(p.tuitionAmount);
  return {
    _id: p.slug,
    programName: p.name,
    universityName: p.university?.name ?? "",
    universityId: p.university?.slug,
    slug: p.slug,
    degreeAwarded: p.degreeAwarded ?? undefined,
    levelOfStudy: p.level ?? undefined,
    fieldOfStudy: p.fieldOfStudy ?? undefined,
    duration: p.duration ?? undefined,
    studyMode: p.studyMode ?? undefined,
    location: p.location ?? undefined,
    language: p.language ?? undefined,
    about: p.about ?? undefined,
    intakes: p.intakes ? [p.intakes] : undefined,
    applicationDeadline: p.applicationDeadline ?? undefined,
    ects: p.ects ?? undefined,
    currency: p.tuitionCurrency ?? undefined,
    tuition:
      amount != null && Number.isFinite(amount)
        ? {
            amount,
            max: p.tuitionMax ?? null,
            basis: p.tuitionBasis ?? undefined,
            currency: p.tuitionCurrency ?? undefined,
            period: p.tuitionPeriod ?? undefined,
            onRequest: false,
          }
        : { onRequest: true },
  };
}

// ---------------------------------------------------------------- catalogue

async function getCatalogue(): Promise<Catalogue> {
  const data = await getJSON<Catalogue>(CATALOGUE_BASE, `/api/catalogue`);
  return {
    universities: data?.universities ?? [],
    programmes: data?.programmes ?? [],
    levels: data?.levels ?? [],
  };
}

export async function getUniversities(limit = 60): Promise<University[]> {
  const { universities } = await getCatalogue();
  return universities.slice(0, limit).map(toUniversity);
}

export async function getUniversity(key: string): Promise<University | null> {
  const data = await getJSON<{ university: ApiUniversity }>(
    CATALOGUE_BASE,
    `/api/universities/${encodeURIComponent(key)}`
  );
  return data?.university ? toUniversity(data.university) : null;
}

export async function getCourses(limit = 24): Promise<{ courses: Course[]; total: number }> {
  const { programmes } = await getCatalogue();
  return { courses: programmes.slice(0, limit).map(toCourse), total: programmes.length };
}

export async function getAllCourses(): Promise<Course[]> {
  const { programmes } = await getCatalogue();
  return programmes.map(toCourse);
}

export async function getCourse(key: string): Promise<Course | null> {
  const data = await getJSON<{ programme: ApiProgramme }>(
    CATALOGUE_BASE,
    `/api/programmes/${encodeURIComponent(key)}`
  );
  return data?.programme ? toCourse(data.programme) : null;
}

/** Level counts, for anything that wants the shape of the catalogue. */
export async function getCourseFilters(): Promise<CourseFilters | null> {
  const { levels } = await getCatalogue();
  if (!levels.length) return null;
  return { categories: levels.map((l) => ({ label: l.level, count: l.count })) };
}

// ---------------------------------------------------------------- guides

type ApiBlog = { id: number; slug: string; title: string; excerpt?: string | null; body?: string | null; coverUrl?: string | null; publishedAt?: string | null; createdAt?: string };

const toBlog = (b: ApiBlog): Blog => ({
  _id: String(b.id),
  slug: b.slug,
  title: b.title,
  excerpt: b.excerpt ?? undefined,
  content: b.body ?? undefined,
  image: b.coverUrl ?? undefined,
  createdAt: b.publishedAt ?? b.createdAt,
});

/** Guides: the admin-managed blogs, falling back to the legacy API until any are published. */
export async function getBlogs(limit = 10): Promise<Blog[]> {
  const own = await getJSON<{ items: ApiBlog[] }>(CATALOGUE_BASE, `/api/content/blogs`);
  if (own?.items?.length) return own.items.slice(0, limit).map(toBlog);
  const data = await getJSON<{ blogs: Blog[] }>(LEGACY_API_BASE, `/api/blogs?limit=${limit}`);
  return data?.blogs ?? [];
}

export async function getBlogBySlug(slug: string): Promise<Blog | null> {
  const own = await getJSON<{ item: ApiBlog }>(CATALOGUE_BASE, `/api/content/blogs/${encodeURIComponent(slug)}`);
  if (own?.item) return toBlog(own.item);
  const data = await getJSON<{ blogs: Blog[] }>(
    LEGACY_API_BASE,
    `/api/blogs?slug=${encodeURIComponent(slug)}`
  );
  return data?.blogs?.[0] ?? null;
}

// ---------------------------------------------------------------- content

export type ServicePageRow = { slug: string; title: string; tagline: string | null; intro: string | null; includes: string | null; steps: string | null; note: string | null; priceNote: string | null };
export type ProviderRow = { id: number; name: string; slug: string; category: string; description: string | null; website: string | null; logoUrl: string | null; highlights: string | null };
export type ScholarshipRow = { slug: string; name: string; provider: string; levels: string | null; amount: string | null; who: string | null; how: string | null; opensOrCloses: string | null; status: string; link: string | null; note: string | null };

/** Admin-managed content; null when the API is unreachable or the table is still empty, so pages keep their built-in copy. */
export async function getContent<T>(collection: "services" | "providers" | "scholarships"): Promise<T[] | null> {
  const data = await getJSON<{ items: T[] }>(CATALOGUE_BASE, `/api/content/${collection}`);
  return data?.items?.length ? data.items : null;
}

// ---------------------------------------------------------------- tools

export type ToolProgramme = {
  slug: string;
  name: string;
  uni: string;
  uniSlug: string;
  kind: string;
  level: string;
  field: string;
  language: string;
  tuitionYear: number | null;
  duration: string;
};

export type ToolUniversity = {
  slug: string;
  name: string;
  city: string;
  canton: string;
  kind: string;
  website: string;
  programmes: number;
  levels: Record<string, number>;
  englishTaught: number;
  languageUnknown: number;
  tuitionMin: number | null;
  tuitionMax: number | null;
  fields: string[];
};


// The catalogue leaves several fields empty (university city, canton and type;
// programme subject). The tools work these out from what is filled in.

const SUBJECTS: [string, RegExp][] = [
  ["Computer science and data", /comput|informati|data|software|artificial intelligence|\bai\b|machine learning|cyber|digital|robotic/i],
  ["Hospitality and tourism", /hospitality|hotel|tourism|culinary|pastry|bakery|event|luxury|food and beverage|gastronom/i],
  ["Finance and economics", /financ|econom|banking|accounting|actuar|quantitative|fintech|wealth|real estate/i],
  ["Life sciences and medicine", /bio|medic|health|pharma|neuro|brain|life science|nursing|midwif|physio|therap|clinical|genetic|molecular|immun|veterinar|nutrition|food science|sport|epidemiol|drug|forensic|md-phd/i],
  ["Business and management", /business|management|marketing|mba|entrepreneur|strateg|innovation|leadership|supply chain|logistics|commerce|\bhr\b|human resource/i],
  ["Engineering", /engineer|mechanic|electric|civil|material|microengineering|microtechn|nano|energy|aerospace|aviation|mobility|automat|industrial|manufactur|photonic|wood technology|systems/i],
  ["Natural sciences and mathematics", /physic|chemi|math|statist|geo|earth|astro|quantum|natural resource/i],
  ["Environment and sustainability", /environment|sustainab|climate|ecolog|agri|forest|water|biodiversity|conservation/i],
  ["Architecture and design", /architect|design|urban|landscape|fine art|visual art|art history|\bmusic|film|media|cinema/i],
  ["Law and international affairs", /\blaw\b|legal|\bllm\b|international relations|international affairs|international studies|development studies|human rights|humanitarian|politic|governance|diplom/i],
  ["Humanities and social sciences", /psycholog|sociol|history|philosoph|linguist|language|literat|education|learning sciences|anthropolog|archaeolog|taphonomy|communication|social|religio|theolog|cultur|english|french|german|italian|lettres|european studies|area studies/i],
];

export function subjectOf(name: string): string {
  for (const [label, re] of SUBJECTS) if (re.test(name)) return label;
  return "";
}

function kindOfName(name: string): string {
  const n = name.toLowerCase();
  if (/\beth\b|epfl|polytechnique|federal institute/.test(n)) return "Federal institute of technology";
  if (/applied sciences|zhaw|fhnw|hes-so|hslu|\bbfh\b|supsi|\bost\b|fachhochschule|haute école|haute ecole/.test(n)) return "University of applied sciences";
  if (/hospitality|hotel|culinary|ehl|glion|les roches|shms|césar ritz|cesar ritz|htmi|bhms|\bimi\b|swiss education group|tourism/.test(n)) return "Hotel and hospitality school";
  if (/business school|school of management|management school|\bibm\b/.test(n)) return "Private business school";
  if (/graduate institute|iheid/.test(n)) return "Graduate institute";
  if (/universit|usi\b|lugano/.test(n)) return "Cantonal university";
  return "Private institution";
}

// Swiss towns that host the campuses in the catalogue. Locations also name
// partner campuses abroad and free text, so only these are taken as a city.
const SWISS_TOWNS = [
  "Zurich", "Winterthur", "Wädenswil", "Geneva", "Carouge", "Lausanne", "Bern", "Bienne", "Biel", "Burgdorf", "Basel", "Muttenz",
  "Brugg", "Windisch", "Olten", "Lucerne", "Emmenbrücke", "Horw", "Zug", "St. Gallen", "Rapperswil-Jona", "Buchs", "Chur", "Lugano",
  "Mendrisio", "Manno", "Viganello", "Locarno", "Bellinzona", "Neuchâtel", "Fribourg", "Sion", "Sierre", "Martigny", "Delémont",
  "Yverdon", "Montreux", "Glion", "Bulle", "Leysin", "Caux", "Brig", "Le Bouveret", "Crans-Montana", "Davos", "Villars",
];

/** The Swiss towns named in a programme's location, e.g. "Irchel Campus, Zurich, Switzerland" → ["Zurich"]. */
function townsIn(location: string | null | undefined): string[] {
  const text = clean(location).toLowerCase();
  return SWISS_TOWNS.filter((t) => text.includes(t.toLowerCase()) || (t === "Zurich" && text.includes("zürich")) || (t === "Geneva" && text.includes("genève")));
}

/** Tuition per year in CHF, or null when the period or currency is unclear. */
function tuitionPerYear(p: ApiProgramme): number | null {
  const amount = p.tuitionAmount == null ? NaN : Number(p.tuitionAmount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const cur = (p.tuitionCurrency || "CHF").toUpperCase();
  if (cur !== "CHF") return null;
  const period = (p.tuitionPeriod || "").toLowerCase();
  if (period.includes("semester")) return Math.round(amount * 2);
  if (period.includes("year") || period.includes("annual")) return Math.round(amount);
  return null;
}

/** The catalogue in the compact shape the tools work from. */
export async function getToolData(): Promise<{ universities: ToolUniversity[]; programmes: ToolProgramme[] }> {
  const { universities, programmes } = await getCatalogue();
  const kindOf = new Map(universities.map((u) => [u.slug, clean(u.kind) || kindOfName(clean(u.name))]));

  const progs: ToolProgramme[] = programmes.map((p) => ({
    slug: p.slug,
    name: clean(p.name),
    uni: clean(p.university?.name),
    uniSlug: p.university?.slug ?? "",
    kind: kindOf.get(p.university?.slug ?? "") ?? "University",
    level: normalizeLevel(p.level ?? undefined),
    field: clean(p.fieldOfStudy) || subjectOf(clean(p.name)),
    language: clean(p.language),
    tuitionYear: tuitionPerYear(p),
    duration: clean(p.duration),
  }));

  const unis: ToolUniversity[] = universities.map((u) => {
    const mine = progs.filter((p) => p.uniSlug === u.slug);
    const levels: Record<string, number> = {};
    for (const p of mine) levels[p.level] = (levels[p.level] ?? 0) + 1;
    const fees = mine.map((p) => p.tuitionYear).filter((x): x is number => x != null);
    const fieldCount = new Map<string, number>();
    for (const p of mine) if (p.field) fieldCount.set(p.field, (fieldCount.get(p.field) ?? 0) + 1);
    const cityCount = new Map<string, number>();
    for (const p of programmes.filter((x) => x.university?.slug === u.slug)) {
      for (const c of townsIn(p.location)) cityCount.set(c, (cityCount.get(c) ?? 0) + 1);
    }
    const ranked = [...cityCount.entries()].sort((a, b) => b[1] - a[1]);
    // A second town only when it hosts a real share, not a single joint programme.
    const cities = ranked.filter(([, n], i) => i === 0 || (i === 1 && n >= Math.max(3, ranked[0][1] * 0.3))).map(([c]) => c);
    return {
      slug: u.slug,
      name: clean(u.name),
      city: clean(u.city) || cities.slice(0, 2).join(" and "),
      canton: clean(u.canton),
      kind: kindOf.get(u.slug) ?? "University",
      website: u.website ?? "",
      programmes: mine.length,
      levels,
      englishTaught: mine.filter((p) => /english/i.test(p.language)).length,
      languageUnknown: mine.filter((p) => !p.language).length,
      tuitionMin: fees.length ? Math.min(...fees) : null,
      tuitionMax: fees.length ? Math.max(...fees) : null,
      fields: [...fieldCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([f]) => f),
    };
  });

  return { universities: unis.sort((a, b) => a.name.localeCompare(b.name)), programmes: progs };
}
