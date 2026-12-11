import Link from "next/link";
import type { Course } from "@/lib/types";
import { clean, normalizeLevel, tuitionLabel } from "@/lib/format";

export default function CourseCard({ c }: { c: Course }) {
  return (
    <Link
      href={`/courses/${c._id}`}
      className="group flex flex-col rounded-lg border border-line bg-white p-5 transition-[border-color,box-shadow] hover:border-navy/40 hover:shadow-hover"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="tag">{normalizeLevel(c.levelOfStudy)}</span>
        {c.language && <span className="text-xs text-ink-soft">{clean(c.language)}</span>}
      </div>

      <h3 className="mt-3 line-clamp-2 font-display text-[17px] font-light italic leading-snug text-navy group-hover:text-brand">
        {clean(c.programName)}
      </h3>
      <p className="mt-1 line-clamp-1 text-sm text-ink-muted">{clean(c.universityName)}</p>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-muted">
        {c.location && <span className="line-clamp-1">{clean(c.location)}</span>}
        {c.duration && <span>{clean(c.duration)}</span>}
      </div>

      <div className="mt-auto pt-4">
        <div className="border-t border-line pt-3 text-sm font-semibold text-navy">{tuitionLabel(c)}</div>
      </div>
    </Link>
  );
}
