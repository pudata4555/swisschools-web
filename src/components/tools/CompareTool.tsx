"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ToolUniversity } from "@/lib/api";
import { Card, control } from "./ui";

const chf = (n: number) => `CHF ${n.toLocaleString("en-CH")}`;

function fees(u: ToolUniversity): string {
  if (u.tuitionMin == null || u.tuitionMax == null) return "Not listed";
  return u.tuitionMin === u.tuitionMax ? `${chf(u.tuitionMin)} a year` : `${chf(u.tuitionMin)} – ${chf(u.tuitionMax)} a year`;
}

const ROWS: { label: string; get: (u: ToolUniversity) => React.ReactNode }[] = [
  { label: "Type", get: (u) => u.kind },
  { label: "Location", get: (u) => [u.city, u.canton].filter(Boolean).join(", ") || "—" },
  { label: "Programmes listed", get: (u) => u.programmes },
  { label: "Bachelor's", get: (u) => u.levels["Bachelor"] ?? 0 },
  { label: "Master's", get: (u) => (u.levels["Masters"] ?? 0) + (u.levels["MBA"] ?? 0) },
  { label: "Doctoral", get: (u) => u.levels["Doctorate"] ?? 0 },
  { label: "Taught in English", get: (u) => (u.languageUnknown === u.programmes ? "Not listed" : `${u.englishTaught} of ${u.programmes}${u.languageUnknown ? ` (language not listed for ${u.languageUnknown})` : ""}`) },
  { label: "Tuition, where listed", get: fees },
  { label: "Main subjects", get: (u) => (u.fields.length ? u.fields.slice(0, 4).join(", ") : "—") },
];

export default function CompareTool({ universities, initial }: { universities: ToolUniversity[]; initial: string[] }) {
  const valid = (s: string) => universities.some((u) => u.slug === s);
  const [picked, setPicked] = useState<string[]>(() => {
    const start = initial.filter(valid).slice(0, 3);
    return start.length ? [...start, "", ""].slice(0, 3) : ["", "", ""];
  });

  useEffect(() => {
    const chosen = picked.filter(Boolean);
    const url = chosen.length ? `?u=${chosen.join(",")}` : window.location.pathname;
    window.history.replaceState(null, "", url);
  }, [picked]);

  const chosen = picked.map((s) => universities.find((u) => u.slug === s) ?? null);
  const shown = chosen.filter((u): u is ToolUniversity => u != null);

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {picked.map((slug, i) => (
          <label key={i} className="block">
            <span className="text-[13px] font-semibold text-[#092759]">Institution {i + 1}</span>
            <select
              className={`${control} mt-1.5`}
              value={slug}
              onChange={(e) => setPicked((p) => p.map((x, j) => (j === i ? e.target.value : x)))}
            >
              <option value="">Choose…</option>
              {universities.map((u) => (
                <option key={u.slug} value={u.slug} disabled={picked.includes(u.slug) && u.slug !== slug}>{u.name}</option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {shown.length < 2 ? (
        <Card><p className="text-[15px] text-[#4A5A78]">Choose at least two institutions to compare them side by side.</p></Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead>
              <tr>
                <th className="w-[200px] py-3 pr-4" />
                {shown.map((u) => (
                  <th key={u.slug} scope="col" className="py-3 pr-4 align-bottom">
                    <span className="font-display text-xl font-light italic text-navy" style={{ lineHeight: 1.15 }}>{u.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.label} className="border-t border-[#E8EEF6] align-top">
                  <th scope="row" className="py-3 pr-4 text-[13px] font-semibold text-[#6B7A94]">{r.label}</th>
                  {shown.map((u) => <td key={u.slug} className="py-3 pr-4 text-[#092759]">{r.get(u)}</td>)}
                </tr>
              ))}
              <tr className="border-t border-[#E8EEF6]">
                <th scope="row" className="py-4 pr-4" />
                {shown.map((u) => (
                  <td key={u.slug} className="py-4 pr-4">
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/universities/${u.slug}`} className="pill pill-line">Profile <i>→</i></Link>
                      {u.website && <a href={u.website} target="_blank" rel="noopener noreferrer" className="pill pill-line">Website <i>↗</i></a>}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
