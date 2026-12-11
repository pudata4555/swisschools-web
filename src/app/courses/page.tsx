import type { Metadata } from "next";
import { getAllCourses } from "@/lib/api";
import CourseFinder from "@/components/CourseFinder";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Find a Course",
  description:
    "Search Swiss degree programmes by subject, level and city. Bachelor, Master, MBA and doctoral programmes for international students.",
};

export default async function CoursesPage({ searchParams }: { searchParams: { q?: string } }) {
  const courses = await getAllCourses();

  return (
    <>
      <section className="bg-white">
        <div className="container-x py-12 lg:py-14">
          <span className="rule" />
          <h1 className="mt-6 font-display text-4xl font-light italic leading-[1.05] text-navy sm:text-5xl">
            Find your programme
          </h1>
          <p className="measure mt-5 text-[17px] leading-relaxed text-ink-muted">
            {courses.length > 0 ? `${courses.length.toLocaleString()} Swiss programmes` : "Swiss programmes"},
            filtered by level and language, with the tuition each one lists.
          </p>
        </div>
      </section>

      <section className="container-x pb-16">
        <CourseFinder courses={courses} initialQuery={searchParams.q ?? ""} />
      </section>
    </>
  );
}
