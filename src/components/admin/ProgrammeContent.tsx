"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { controlClass, ErrorNote } from "@/components/admin/ui";

// The full programme page content (stored as JSON in `details`), edited as
// plain fields: lists one item per line, costs as "Label: value" lines. Keys
// this form does not show are kept as they are.

type Details = Record<string, unknown>;

const lines = (v: unknown) => (Array.isArray(v) ? v.map(String).join("\n") : "");
const toLines = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);
const pairs = (v: unknown) =>
  Array.isArray(v) ? v.map((p: { label?: string; value?: string }) => `${p.label ?? ""}: ${p.value ?? ""}`).join("\n") : "";
const toPairs = (t: string) =>
  toLines(t).map((l) => {
    const i = l.indexOf(":");
    return i === -1 ? { label: l, value: "" } : { label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() };
  });
const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

const FIELDS = [
  ["about", "About the programme", "text"],
  ["highlights", "Highlights", "lines"],
  ["specialisations", "Specialisations", "lines"],
  ["structure", "Structure and modules", "lines"],
  ["careers", "Career paths", "lines"],
  ["outcomes", "Learning outcomes", "lines"],
  ["academic", "Admission: academic", "lines"],
  ["language", "Admission: language", "lines"],
  ["documents", "Documents required", "lines"],
  ["fees", "Tuition and fees", "pairs"],
  ["living", "Living costs", "pairs"],
  ["costNote", "Cost note", "text"],
  ["why", "Why study it", "lines"],
] as const;

type Key = (typeof FIELDS)[number][0];

function read(d: Details): Record<Key, string> {
  const adm = obj(d.admission);
  const t = obj(d.tuition);
  return {
    about: String(d.about ?? ""),
    highlights: lines(d.highlights),
    specialisations: lines(obj(d.specialisations).items),
    structure: lines(obj(d.structure).items),
    careers: lines(obj(d.careers).roles),
    outcomes: lines(obj(d.outcomes).items),
    academic: lines(adm.academic),
    language: lines(adm.language),
    documents: lines(adm.documents),
    fees: pairs(t.fees),
    living: pairs(t.living),
    costNote: String(t.note ?? ""),
    why: lines(d.why),
  };
}

function write(d: Details, f: Record<Key, string>): Details {
  const adm = obj(d.admission);
  const t = obj(d.tuition);
  return {
    ...d,
    about: f.about.trim() || undefined,
    highlights: toLines(f.highlights),
    specialisations: { ...obj(d.specialisations), items: toLines(f.specialisations) },
    structure: { ...obj(d.structure), items: toLines(f.structure) },
    careers: { ...obj(d.careers), roles: toLines(f.careers) },
    outcomes: { ...obj(d.outcomes), items: toLines(f.outcomes) },
    admission: { ...adm, academic: toLines(f.academic), language: toLines(f.language), documents: toLines(f.documents) },
    tuition: { ...t, fees: toPairs(f.fees), living: toPairs(f.living), note: f.costNote.trim() },
    why: toLines(f.why),
  };
}

export default function ProgrammeContent({ id, endpoint = "/programmes" }: { id: number; endpoint?: string }) {
  const [details, setDetails] = useState<Details>({});
  const [form, setForm] = useState<Record<Key, string> | null>(null);
  const [extra, setExtra] = useState({ degreeAwarded: "", department: "", applicationDeadline: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    adminApi<{ programme: { details: string | null; degreeAwarded: string | null; department: string | null; applicationDeadline: string | null } }>(`${endpoint}/${id}`)
      .then(({ programme: p }) => {
        let d: Details = {};
        try { d = p.details ? JSON.parse(p.details) : {}; } catch { d = {}; }
        setDetails(d);
        setForm(read(d));
        setExtra({ degreeAwarded: p.degreeAwarded ?? "", department: p.department ?? "", applicationDeadline: p.applicationDeadline ?? "" });
      })
      .catch((e) => setError((e as Error).message));
  }, [id, endpoint]);

  async function save() {
    if (!form) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await adminApi(`${endpoint}/${id}`, { method: "PATCH", body: { details: write(details, form), ...extra } });
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!form) return error ? <ErrorNote>{error}</ErrorNote> : <p className="text-[13px] text-ink-muted">Loading the programme page content…</p>;

  return (
    <div className="panel mt-4 p-5">
      <p className="text-[13px] font-semibold text-navy">Programme page content</p>
      <p className="mt-1 text-[12px] text-ink-muted">Lists: one item per line. Costs: one per line as Label: value.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {(["degreeAwarded", "department", "applicationDeadline"] as const).map((k) => (
          <label key={k} className="block">
            <span className="mb-1 block text-[12px] font-medium text-navy">{{ degreeAwarded: "Degree awarded", department: "Department", applicationDeadline: "Application deadline" }[k]}</span>
            <input value={extra[k]} onChange={(e) => setExtra((x) => ({ ...x, [k]: e.target.value }))} className={`${controlClass} w-full`} />
          </label>
        ))}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {FIELDS.map(([key, label, kind]) => (
          <label key={key} className={`block ${key === "about" ? "sm:col-span-2" : ""}`}>
            <span className="mb-1 block text-[12px] font-medium text-navy">{label}</span>
            <textarea
              value={form[key]}
              onChange={(e) => setForm((f) => (f ? { ...f, [key]: e.target.value } : f))}
              rows={key === "about" ? 5 : 4}
              placeholder={kind === "pairs" ? "International students: CHF 2,190 per semester" : undefined}
              className={`${controlClass} w-full`}
            />
          </label>
        ))}
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="mt-4 flex items-center gap-3">
        <button type="button" onClick={save} disabled={busy} className="btn-primary disabled:opacity-60">{busy ? "Saving…" : "Save page content"}</button>
        {saved && <span className="text-[13px] text-emerald-700">Saved. The programme page updates within five minutes.</span>}
      </div>
    </div>
  );
}
