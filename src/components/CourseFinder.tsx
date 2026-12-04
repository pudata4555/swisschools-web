"use client";

import { useMemo, useState } from "react";
import type { Course } from "@/lib/types";
import CourseCard from "./CourseCard";
import { clean, normalizeLevel } from "@/lib/format";

const PAGE_SIZE = 12;

export default function CourseFinder({ courses, initialQuery = "" }: { courses: Course[]; initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [level, setLevel] = useState("All");
  const [page, setPage] = useState(1);

  const levels = useMemo(() => {
    const set = new Set<string>();
    courses.forEach((c) => set.add(normalizeLevel(c.levelOfStudy)));
    return ["All", ...Array.from(set).sort()];
  }, [courses]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return courses.filter((c) => {
      if (level !== "All" && normalizeLevel(c.levelOfStudy) !== level) return false;
      if (!needle) return true;
      return (
        clean(c.programName).toLowerCase().includes(needle) ||
        clean(c.universityName).toLowerCase().includes(needle) ||
        clean(c.location).toLowerCase().includes(needle)
      );
    });
  }, [courses, q, level]);

  const shown = filtered.slice(0, page * PAGE_SIZE);

  return (
    <div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="h-fit lg:sticky lg:top-24">
        <label className="text-[13px] font-semibold text-navy">Search</label>
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Programme, university, city"
          className="mt-2 w-full rounded-md border border-line px-3 py-2.5 text-sm outline-none focus:border-navy"
        />

        <div className="mt-7 text-[13px] font-semibold text-navy">Level</div>
        <div className="mt-3 flex flex-col">
          {levels.map((l) => {
            const active = level === l;
            return (
              <button
                key={l}
                onClick={() => { setLevel(l); setPage(1); }}
                className={`flex items-center justify-between border-b border-line py-2 text-left text-sm transition-colors ${
                  active ? "font-semibold text-brand" : "text-ink-muted hover:text-navy"
                }`}
              >
                {l}
                {active && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
              </button>
            );
          })}
        </div>
      </aside>

      <div>
        <p className="mb-6 text-sm text-ink-muted">
          <span className="font-display text-lg font-bold text-navy">{filtered.length}</span> programmes
          {level !== "All" ? ` at ${level} level` : ""}
          {q ? ` matching “${q}”` : ""}
        </p>
        {shown.length === 0 ? (
          <div className="rounded-lg border border-line bg-white p-12 text-center text-ink-muted">
            No programmes match these filters.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((c) => (
              <CourseCard key={c._id} c={c} />
            ))}
          </div>
        )}
        {shown.length < filtered.length && (
          <div className="mt-10 text-center">
            <button onClick={() => setPage((p) => p + 1)} className="btn-outline">
              Load more
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
