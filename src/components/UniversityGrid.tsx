"use client";

import { useMemo, useState } from "react";
import type { University } from "@/lib/types";
import UniversityCard from "./UniversityCard";
import { clean } from "@/lib/format";

export default function UniversityGrid({
  universities,
  counts,
}: {
  universities: University[];
  counts: Record<string, number>;
}) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return universities;
    return universities.filter((u) => clean(u.universityName).toLowerCase().includes(n));
  }, [universities, q]);

  return (
    <>
      <div className="flex flex-col gap-3 border-b border-line pb-6 sm:flex-row sm:items-center sm:justify-between">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name, e.g. ETH, Geneva, hospitality"
          aria-label="Search universities"
          className="w-full rounded-md border border-line px-4 py-3 text-sm outline-none focus:border-navy sm:max-w-md"
        />
        <p className="text-sm text-ink-muted">
          Showing <span className="font-semibold text-navy">{list.length}</span> of {universities.length}
        </p>
      </div>

      {list.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-display text-lg font-semibold text-navy">No universities match “{q}”.</p>
          <p className="mt-1 text-sm text-ink-muted">Try a shorter name or a city.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((u) => (
            <UniversityCard key={u._id} u={u} count={counts[clean(u.universityName).toLowerCase()]} />
          ))}
        </div>
      )}
    </>
  );
}
