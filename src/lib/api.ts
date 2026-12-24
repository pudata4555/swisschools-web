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

export async function getBlogs(limit = 10): Promise<Blog[]> {
  const data = await getJSON<{ blogs: Blog[] }>(LEGACY_API_BASE, `/api/blogs?limit=${limit}`);
  return data?.blogs ?? [];
}

export async function getBlogBySlug(slug: string): Promise<Blog | null> {
  const data = await getJSON<{ blogs: Blog[] }>(
    LEGACY_API_BASE,
    `/api/blogs?slug=${encodeURIComponent(slug)}`
  );
  return data?.blogs?.[0] ?? null;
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
  tuitionMin: number | null;
  tuitionMax: number | null;
  fields: string[];
};

/** Tuition per year in CHF, or null when the period or currency is unclear. */
function tuitionPerYear(p: ApiProgramme): number | null {
  const amount = p.tuitionAmount == null ? NaN : Number(p.tuitionAmount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const cur = (p.tuitionCurrency || "CHF").toUpperCase();
  if (cur !== "CHF") return null;
  const period = (p.tuitionPeriod || "").toLowerCase();
  if (period.includes("semester")) return Math.round(amount * 2);
  if (period.includes("year") || period.includes("annual") || period === "") return Math.round(amount);
  return null;
}

/** The catalogue in the compact shape the tools work from. */
export async function getToolData(): Promise<{ universities: ToolUniversity[]; programmes: ToolProgramme[] }> {
  const { universities, programmes } = await getCatalogue();
  const kindOf = new Map(universities.map((u) => [u.slug, clean(u.kind) || "University"]));

  const progs: ToolProgramme[] = programmes.map((p) => ({
    slug: p.slug,
    name: clean(p.name),
    uni: clean(p.university?.name),
    uniSlug: p.university?.slug ?? "",
    kind: kindOf.get(p.university?.slug ?? "") ?? "University",
    level: normalizeLevel(p.level ?? undefined),
    field: clean(p.fieldOfStudy),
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
    return {
      slug: u.slug,
      name: clean(u.name),
      city: clean(u.city),
      canton: clean(u.canton),
      kind: clean(u.kind) || "University",
      website: u.website ?? "",
      programmes: mine.length,
      levels,
      englishTaught: mine.filter((p) => /english/i.test(p.language)).length,
      tuitionMin: fees.length ? Math.min(...fees) : null,
      tuitionMax: fees.length ? Math.max(...fees) : null,
      fields: [...fieldCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([f]) => f),
    };
  });

  return { universities: unis.sort((a, b) => a.name.localeCompare(b.name)), programmes: progs };
}
