"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Course } from "@/lib/types";
import CourseCard from "./CourseCard";
import { clean, normalizeLevel, tuitionLabel } from "@/lib/format";

const PAGE_SIZE = 24;

export default function CourseFinder({ courses, initialQuery = "", initialLevel = "All" }: { courses: Course[]; initialQuery?: string; initialLevel?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [level, setLevel] = useState(initialLevel || "All");
  const [language, setLanguage] = useState("All");
  const [page, setPage] = useState(1);

  const levels = useMemo(() => {
    const set = new Set<string>();
    courses.forEach((c) => set.add(normalizeLevel(c.levelOfStudy)));
    return ["All", ...Array.from(set).sort()];
  }, [courses]);

  const languages = useMemo(() => {
    const set = new Set<string>();
    courses.forEach((c) => {
      const l = clean(c.language);
      if (l) set.add(l);
    });
    return ["All", ...Array.from(set).sort()];
  }, [courses]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return courses.filter((c) => {
      if (level !== "All" && normalizeLevel(c.levelOfStudy) !== level) return false;
      if (language !== "All" && clean(c.language) !== language) return false;
      if (!needle) return true;
      return (
        clean(c.programName).toLowerCase().includes(needle) ||
        clean(c.universityName).toLowerCase().includes(needle) ||
        clean(c.location).toLowerCase().includes(needle)
      );
    });
  }, [courses, q, level, language]);

  const shown = filtered.slice(0, page * PAGE_SIZE);
  const reset = () => { setQ(""); setLevel("All"); setLanguage("All"); setPage(1); };
  const filtersOn = q !== "" || level !== "All" || language !== "All";

  const selectClass =
    "mt-2 h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-navy outline-none focus:border-brand";

  return (
    <div>
      {/* FILTER BAR — the controls sit across the top, not down the side */}
      <div className="rounded-lg border border-line bg-white p-5 sm:p-6">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
          <div>
            <label htmlFor="cf-q" className="text-[13px] font-semibold text-navy">Search</label>
            <input
              id="cf-q"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Programme, university or city"
              className="mt-2 h-11 w-full rounded-md border border-line px-3 text-sm outline-none focus:border-brand"
            />
          </div>

          <div>
            <label htmlFor="cf-level" className="text-[13px] font-semibold text-navy">Level</label>
            <select
              id="cf-level"
              value={level}
              onChange={(e) => { setLevel(e.target.value); setPage(1); }}
              className={selectClass}
            >
              {levels.map((l) => <option key={l} value={l}>{l === "All" ? "All levels" : l}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="cf-language" className="text-[13px] font-semibold text-navy">Language</label>
            <select
              id="cf-language"
              value={language}
              onChange={(e) => { setLanguage(e.target.value); setPage(1); }}
              className={selectClass}
            >
              {languages.map((l) => <option key={l} value={l}>{l === "All" ? "All languages" : l}</option>)}
            </select>
          </div>

          <button
            type="button"
            onClick={reset}
            disabled={!filtersOn}
            className="btn-outline h-11 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      </div>

      <p className="mt-6 text-sm text-ink-muted" role="status">
        <span className="font-display text-lg font-light italic text-navy">{filtered.length.toLocaleString()}</span>{" "}
        programme{filtered.length === 1 ? "" : "s"}
        {level !== "All" ? ` at ${level} level` : ""}
        {language !== "All" ? `, taught in ${language}` : ""}
        {q ? ` matching “${q}”` : ""}
      </p>

      {shown.length === 0 ? (
        <div className="mt-6 rounded-lg border border-line bg-white p-12 text-center text-ink-muted">
          No programmes match these filters.
        </div>
      ) : (
        <>
          {/* Dense table on large screens */}
          <div className="mt-6 hidden overflow-hidden rounded-lg border border-line bg-white lg:block">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Swiss programmes matching your filters</caption>
              <thead>
                <tr className="border-b border-line text-[13px] text-ink-muted">
                  <th scope="col" className="px-5 py-3 font-semibold">Programme</th>
                  <th scope="col" className="px-5 py-3 font-semibold">University</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Level</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Language</th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">Tuition</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c._id} className="group border-b border-line last:border-0 hover:bg-paper">
                    <td className="px-5 py-4">
                      <Link href={`/courses/${c._id}`} className="font-display text-[15px] font-medium text-navy group-hover:text-brand">
                        {clean(c.programName)}
                      </Link>
                      {c.duration && <div className="mt-0.5 text-[13px] text-ink-soft">{clean(c.duration)}</div>}
                    </td>
                    <td className="px-5 py-4 text-sm text-ink-muted">
                      {clean(c.universityName)}
                      {c.location && <div className="mt-0.5 text-[13px] text-ink-soft">{clean(c.location)}</div>}
                    </td>
                    <td className="px-5 py-4"><span className="tag">{normalizeLevel(c.levelOfStudy)}</span></td>
                    <td className="px-5 py-4 text-sm text-ink-muted">{clean(c.language) || "—"}</td>
                    <td className="px-5 py-4 text-right text-sm font-medium text-navy">{tuitionLabel(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards below lg, where a five-column table cannot work */}
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:hidden">
            {shown.map((c) => <CourseCard key={c._id} c={c} />)}
          </div>
        </>
      )}

      {shown.length < filtered.length && (
        <div className="mt-10 text-center">
          <button onClick={() => setPage((p) => p + 1)} className="btn-outline">
            Show more ({(filtered.length - shown.length).toLocaleString()} left)
          </button>
        </div>
      )}
    </div>
  );
}
