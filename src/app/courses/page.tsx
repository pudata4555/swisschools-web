import type { Metadata } from "next";
import Link from "next/link";
import { getAllCourses } from "@/lib/api";
import CourseFinder from "@/components/CourseFinder";
import PageIntro, { Stone } from "@/components/PageIntro";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Find a Course",
  description:
    "Search Swiss degree programmes by subject, level and language. Bachelor, Master, MBA and doctoral programmes for international students.",
};

export default async function CoursesPage({ searchParams }: { searchParams: { q?: string; level?: string } }) {
  const courses = await getAllCourses();

  return (
    <>
      <PageIntro
        label="Courses"
        title="Find your programme"
        aside={
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link className="pill pill-line" href="/tools/profile-evaluation">Get a shortlist for your profile <i>→</i></Link>
          </div>
        }
      >
        <p>
          {courses.length > 0 ? `${courses.length.toLocaleString()} Swiss programmes` : "Swiss programmes"}, filtered by
          level and language. Fees are what an international student pays: most public universities charge students who
          move to Switzerland to study more than residents.
        </p>
      </PageIntro>

      <Stone>
        <CourseFinder courses={courses} initialQuery={searchParams.q ?? ""} initialLevel={searchParams.level ?? "All"} />
      </Stone>
    </>
  );
}
