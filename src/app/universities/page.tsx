import type { Metadata } from "next";
import { getUniversities, getAllCourses } from "@/lib/api";
import UniversityGrid from "@/components/UniversityGrid";
import { clean } from "@/lib/format";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Swiss Universities",
  description:
    "Every Swiss institution on SwisSchools: public research universities, universities of applied sciences and hospitality schools, with their programmes for international students.",
};

export default async function UniversitiesPage() {
  const [universities, courses] = await Promise.all([getUniversities(100), getAllCourses()]);

  const counts: Record<string, number> = {};
  for (const c of courses) {
    const k = clean(c.universityName).toLowerCase();
    counts[k] = (counts[k] || 0) + 1;
  }

  return (
    <>
      <section className="border-b border-line">
        <div className="container-x py-14 lg:py-20">
          <span className="rule" />
          <h1 className="mt-5 max-w-3xl font-display text-4xl font-light italic leading-[1.05] text-navy sm:text-5xl">
            Swiss universities, in one place.
          </h1>
          <p className="measure mt-5 text-lg text-ink-muted">
            {universities.length} institutions across Switzerland — the federal institutes,
            the cantonal universities, universities of applied sciences and the hospitality
            schools — with {courses.length} programmes open to international students.
          </p>
        </div>
      </section>

      <section className="container-x py-10">
        <UniversityGrid universities={universities} counts={counts} />
      </section>
    </>
  );
}
