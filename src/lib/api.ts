import type { Blog, Course, CourseFilters, University } from "./types";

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
