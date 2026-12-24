import type { Metadata } from "next";
import Link from "next/link";
import { getUniversities, getAllCourses } from "@/lib/api";
import UniversityGrid from "@/components/UniversityGrid";
import PageIntro, { Stone } from "@/components/PageIntro";
import { clean } from "@/lib/format";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Swiss Universities",
  description:
    "Every Swiss institution on SwisSchools: federal institutes, cantonal universities, universities of applied sciences and hospitality schools, with their programmes for international students.",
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
      <PageIntro
        label="Universities"
        title="Swiss universities, in one place"
        aside={
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link className="pill pill-line" href="/tools/compare">Compare universities <i>→</i></Link>
            <Link className="pill pill-line" href="/tools/eligibility">Check where you stand <i>→</i></Link>
          </div>
        }
      >
        <p>
          {universities.length > 0 ? universities.length : "All the"} institutions across Switzerland: the federal
          institutes, the cantonal universities, universities of applied sciences and the hospitality schools, with{" "}
          {courses.length > 0 ? courses.length.toLocaleString() : "their"} programmes open to international students.
        </p>
      </PageIntro>

      <Stone>
        <UniversityGrid universities={universities} counts={counts} />
      </Stone>
    </>
  );
}
