"use client";

import { useEffect, useMemo, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { useAuth } from "@/components/AuthProvider";
import { ErrorNote, Loading, PageHead, controlClass } from "@/components/admin/ui";
import { assess, DEFAULT_RULES, parseRules, RULES_KEY, type Lang, type Rules } from "@/lib/eligibility";

type Row = { key: string; value: string; updatedByName: string | null; updatedAt: string };

// One row per number: where it lives in Rules, what it means, and its kind.
type NumField = { path: string[]; label: string; kind: "pct" | "band" };
type LangField = { path: string[]; label: string; kind: "lang" };
type F = NumField | LangField;

const SECTIONS: { title: string; note: string; fields: F[] }[] = [
  {
    title: "Master's: ETH Zurich and EPFL",
    note: "Below the English score: unlikely. Then marks decide likely, possible or unlikely.",
    fields: [
      { path: ["master", "federal", "ielts"], label: "Minimum English (IELTS band)", kind: "band" },
      { path: ["master", "federal", "likely"], label: "Marks for “likely”", kind: "pct" },
      { path: ["master", "federal", "possible"], label: "Marks for “possible”", kind: "pct" },
    ],
  },
  {
    title: "Master's: cantonal universities",
    note: "Below the lower English score: unlikely. Between the two: possible. At or above the higher score, marks decide.",
    fields: [
      { path: ["master", "cantonal", "ieltsMin"], label: "Lower English bar (IELTS)", kind: "band" },
      { path: ["master", "cantonal", "ieltsFull"], label: "English most programmes ask (IELTS)", kind: "band" },
      { path: ["master", "cantonal", "likely"], label: "Marks for “likely”", kind: "pct" },
      { path: ["master", "cantonal", "possible"], label: "Marks for “possible”", kind: "pct" },
    ],
  },
  {
    title: "Master's: universities of applied sciences",
    note: "Below the English score: unlikely. Then marks decide.",
    fields: [
      { path: ["master", "uas", "ielts"], label: "Minimum English (IELTS)", kind: "band" },
      { path: ["master", "uas", "likely"], label: "Marks for “likely”", kind: "pct" },
      { path: ["master", "uas", "possible"], label: "Marks for “possible”", kind: "pct" },
    ],
  },
  {
    title: "Master's: hotel and business schools",
    note: "English and marks both met: likely. English at the pathway level, or no test yet: possible.",
    fields: [
      { path: ["master", "private", "ielts"], label: "English for direct entry (IELTS)", kind: "band" },
      { path: ["master", "private", "marks"], label: "Marks for direct entry", kind: "pct" },
      { path: ["master", "private", "pathwayIelts"], label: "English for a pathway (IELTS)", kind: "band" },
    ],
  },
  {
    title: "Bachelor's: ETH Zurich and EPFL",
    note: "Below this level in German or French: unlikely. At it: the entrance-exam route.",
    fields: [{ path: ["bachelor", "federal", "lang"], label: "German or French level", kind: "lang" }],
  },
  {
    title: "Bachelor's: cantonal universities",
    note: "With completed university years in India, this language level makes it likely.",
    fields: [{ path: ["bachelor", "cantonal", "lang"], label: "German or French level", kind: "lang" }],
  },
  {
    title: "Bachelor's: universities of applied sciences",
    note: "Marks met, and either the English score or the language level: possible.",
    fields: [
      { path: ["bachelor", "uas", "marks"], label: "Class XII marks", kind: "pct" },
      { path: ["bachelor", "uas", "ielts"], label: "English (IELTS)", kind: "band" },
      { path: ["bachelor", "uas", "lang"], label: "Or German/French level", kind: "lang" },
    ],
  },
  {
    title: "Bachelor's: hotel and business schools",
    note: "Both met: likely. Marks only: possible, with a foundation year.",
    fields: [
      { path: ["bachelor", "private", "marks"], label: "Class XII marks", kind: "pct" },
      { path: ["bachelor", "private", "ielts"], label: "English (IELTS)", kind: "band" },
    ],
  },
];

const get = (o: unknown, path: string[]): unknown => path.reduce<unknown>((x, k) => (x as Record<string, unknown>)?.[k], o);
function set<T>(o: T, path: string[], v: unknown): T {
  const copy = structuredClone(o) as Record<string, unknown>;
  let cur = copy;
  for (const k of path.slice(0, -1)) cur = cur[k] as Record<string, unknown>;
  cur[path[path.length - 1]] = v;
  return copy as T;
}

const VERDICT: Record<string, string> = { likely: "Likely", possible: "Possible", unlikely: "Unlikely", route: "Exam / route" };

export default function ToolRulesPage() {
  const { student: account } = useAuth();
  const [rules, setRules] = useState<Rules | null>(null);
  const [saved, setSaved] = useState<Row | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reviewer, setReviewer] = useState("");
  const [markReviewed, setMarkReviewed] = useState(false);
  // Try it: a sample applicant against the numbers on screen.
  const [sample, setSample] = useState({ marks: "72", ielts: "6.5" });

  useEffect(() => {
    adminApi<{ items: Row[] }>("/site-text")
      .then((d) => {
        const row = d.items.find((r) => r.key === RULES_KEY) ?? null;
        setSaved(row);
        const r = parseRules(row?.value);
        setRules(r);
        setReviewer(r.reviewedBy ?? "");
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  const preview = useMemo(() => {
    if (!rules) return [];
    const marks = Number(sample.marks);
    const ielts = sample.ielts === "" ? null : Number(sample.ielts);
    if (!Number.isFinite(marks)) return [];
    return assess({ level: "master", marks, ielts, degreeYears: 4, uniYears: 0, german: "none", french: "none" }, rules);
  }, [rules, sample]);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!rules) return <Loading />;

  const changedFromDefault = JSON.stringify({ ...rules, reviewedBy: null, reviewedAt: null }) !== JSON.stringify(DEFAULT_RULES);

  async function save(next: Rules | null) {
    setBusy(true);
    setStatus(null);
    try {
      let value = "";
      if (next) {
        // Every number must be a real value in range; the public pages would
        // quietly use the default for one that is not, which hides the mistake.
        const bad = [
          ...(Number.isFinite(next.cgpaFactor) && next.cgpaFactor >= 5 && next.cgpaFactor <= 10 ? [] : ["CGPA multiplier (5 to 10)"]),
          ...SECTIONS.flatMap((sec) =>
            sec.fields
              .filter((f) => f.kind !== "lang")
              .filter((f) => {
                const v = get(next, f.path);
                const max = f.kind === "band" ? 9 : 100;
                return typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > max;
              })
              .map((f) => `${sec.title}: ${f.label}`),
          ),
        ];
        if (bad.length) throw new Error(`Check these values: ${bad.join("; ")}.`);

        const out: Rules = { ...next };
        const strip = (r: Rules) => JSON.stringify({ ...r, reviewedBy: null, reviewedAt: null });
        // A changed number is no longer what the counsellor signed off.
        if (!markReviewed && saved && strip(parseRules(saved.value)) !== strip(next)) {
          out.reviewedBy = null;
          out.reviewedAt = null;
        }
        if (markReviewed) {
          if (!reviewer.trim()) throw new Error("Enter the name of the counsellor who reviewed the numbers.");
          out.reviewedBy = reviewer.trim();
          out.reviewedAt = new Date().toISOString().slice(0, 10);
        }
        value = JSON.stringify(out);
        setRules(out);
      }
      // An empty value removes the saved set, so the tools fall back to the defaults.
      await adminApi("/site-text", { method: "PUT", body: { entries: { [RULES_KEY]: value } } });
      if (!next) {
        setRules(DEFAULT_RULES);
        setReviewer("");
      }
      setSaved(value ? { key: RULES_KEY, value, updatedByName: account?.fullName ?? null, updatedAt: new Date().toISOString() } : null);
      setMarkReviewed(false);
      setStatus(next ? "Saved. The tool pages pick the new numbers up within a minute." : "Back to the defaults.");
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const input = (f: F) => {
    const v = get(rules, f.path);
    if (f.kind === "lang") {
      return (
        <select value={String(v)} onChange={(e) => setRules(set(rules, f.path, e.target.value as Lang))} className={`${controlClass} w-28`}>
          <option value="B1">B1</option>
          <option value="B2">B2</option>
          <option value="C1">C1</option>
        </select>
      );
    }
    const band = f.kind === "band";
    return (
      <span className="inline-flex items-center gap-1.5">
        <input
          type="number"
          step={band ? 0.5 : 1}
          min={0}
          max={band ? 9 : 100}
          value={String(v)}
          onChange={(e) => setRules(set(rules, f.path, e.target.value === "" ? "" : Number(e.target.value)))}
          className={`${controlClass} w-24 text-right`}
        />
        <span className="w-4 text-[13px] text-ink-muted">{band ? "" : "%"}</span>
      </span>
    );
  };

  return (
    <div className="max-w-4xl">
      <PageHead
        title="Tool thresholds"
        intro="The numbers behind the eligibility checker and the profile evaluation. A counsellor should check them against what schools are admitting this year; when they have, tick “reviewed” and the tool pages say so."
      />

      <div className="mt-6 rounded-lg border border-line bg-white p-5 text-[14px]">
        {rules.reviewedBy && rules.reviewedAt ? (
          <p><span className="font-semibold text-emerald-700">Reviewed</span> by {rules.reviewedBy} on {new Date(rules.reviewedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. The tool pages show this.</p>
        ) : (
          <p><span className="font-semibold text-brand">Not reviewed yet.</span> {changedFromDefault ? "These numbers have been changed but not signed off." : "These are the starting rules of thumb set when the tools were built."}</p>
        )}
        {saved && <p className="mt-1 text-[13px] text-ink-muted">Last saved {saved.updatedByName ? `by ${saved.updatedByName} ` : ""}on {new Date(saved.updatedAt).toLocaleDateString("en-GB")}.</p>}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
        <div className="space-y-4">
          <section className="rounded-lg border border-line bg-white p-5">
            <h2 className="text-[15px] font-semibold text-navy">CGPA to percentage</h2>
            <label className="mt-3 flex items-center justify-between gap-4 text-[14px]">
              <span>A CGPA out of 10 is multiplied by</span>
              <input
                type="number"
                step={0.1}
                min={5}
                max={10}
                value={String(rules.cgpaFactor)}
                onChange={(e) => setRules({ ...rules, cgpaFactor: e.target.value === "" ? ("" as unknown as number) : Number(e.target.value) })}
                className={`${controlClass} w-24 text-right`}
              />
            </label>
          </section>
          {SECTIONS.map((sec) => (
            <section key={sec.title} className="rounded-lg border border-line bg-white p-5">
              <h2 className="text-[15px] font-semibold text-navy">{sec.title}</h2>
              <p className="mt-1 text-[13px] text-ink-muted">{sec.note}</p>
              <div className="mt-3 divide-y divide-line">
                {sec.fields.map((f) => {
                  const def = get(DEFAULT_RULES, f.path);
                  const now = get(rules, f.path);
                  return (
                    <label key={f.path.join(".")} className="flex items-center justify-between gap-4 py-2 text-[14px]">
                      <span>
                        {f.label}
                        {String(def) !== String(now) && <span className="ml-2 text-[12px] text-ink-muted">default {String(def)}</span>}
                      </span>
                      {input(f)}
                    </label>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4">
          <section className="rounded-lg border border-line bg-white p-5">
            <h2 className="text-[15px] font-semibold text-navy">Try it</h2>
            <p className="mt-1 text-[13px] text-ink-muted">A Master&apos;s applicant, with the numbers on screen.</p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-[13px]">
              <label>Marks %<input type="number" value={sample.marks} onChange={(e) => setSample({ ...sample, marks: e.target.value })} className={`${controlClass} mt-1 w-full`} /></label>
              <label>IELTS<input type="number" step={0.5} value={sample.ielts} onChange={(e) => setSample({ ...sample, ielts: e.target.value })} className={`${controlClass} mt-1 w-full`} /></label>
            </div>
            <ul className="mt-3 space-y-1.5 text-[13px]">
              {preview.map((r) => (
                <li key={r.group} className="flex justify-between gap-3">
                  <span className="text-ink-muted">{r.group}</span>
                  <span className="font-semibold text-navy">{VERDICT[r.verdict] ?? r.verdict}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-line bg-white p-5">
            <label className="flex items-start gap-2 text-[14px]">
              <input type="checkbox" checked={markReviewed} onChange={(e) => setMarkReviewed(e.target.checked)} className="mt-1" />
              <span>A counsellor has reviewed these numbers</span>
            </label>
            {markReviewed && (
              <label className="mt-3 block text-[13px]">
                Counsellor&apos;s name
                <input value={reviewer} onChange={(e) => setReviewer(e.target.value)} className={`${controlClass} mt-1 w-full`} placeholder="Shown on the tool pages" />
              </label>
            )}
            <button type="button" disabled={busy} onClick={() => save(rules)} className="mt-4 w-full rounded-md bg-brand px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">
              {busy ? "Saving…" : "Save"}
            </button>
            {saved && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Go back to the default numbers? The review note is removed too.")) void save(null);
                }}
                className="mt-2 w-full text-[13px] text-ink-muted underline hover:text-brand"
              >
                Reset to defaults
              </button>
            )}
            {status && <p role="status" className="mt-3 text-[13px] text-ink-muted">{status}</p>}
            <p className="mt-3 text-[12px] text-ink-muted">Saving changed numbers without ticking the box removes the earlier review note, because the numbers are no longer the ones that were signed off.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
