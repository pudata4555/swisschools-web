"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ToolProgramme } from "@/lib/api";
import { assess, DEFAULT_RULES, type Rules } from "@/lib/eligibility";
import { TESTS, bandLabel, toIelts, type Test } from "@/lib/scores";
import { apiFetch, ApiError } from "@/lib/auth-client";
import { Card, Chip, Label, Segmented, control } from "./ui";

type Answers = {
  level: "Bachelor" | "Masters" | "MBA" | "Doctorate";
  field: string;
  language: "english" | "german" | "french";
  budget: number; // CHF a year; 0 = no limit
  marks: string;
  test: Test | "none";
  score: string;
  intake: string;
};

const START: Answers = { level: "Masters", field: "", language: "english", budget: 0, marks: "", test: "ielts", score: "", intake: "Autumn 2027" };

const BUDGETS = [
  { value: 5000, label: "Up to CHF 5,000" },
  { value: 20000, label: "Up to CHF 20,000" },
  { value: 40000, label: "Up to CHF 40,000" },
  { value: 0, label: "No fixed limit" },
];

const STEPS = ["Level", "Subject", "Language", "Budget", "Marks", "English", "Intake"] as const;

const chf = (n: number) => `CHF ${n.toLocaleString("en-CH")}`;

export default function ProfileQuiz({ programmes, rules = DEFAULT_RULES }: { programmes: ToolProgramme[]; rules?: Rules }) {
  const [a, setA] = useState<Answers>(START);
  const [step, setStep] = useState(0);
  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setA((x) => ({ ...x, [k]: v }));
  const done = step >= STEPS.length;

  const fields = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of programmes) if (p.level === a.level && p.field) count.set(p.field, (count.get(p.field) ?? 0) + 1);
    return [...count.entries()].sort((x, y) => y[1] - x[1]).slice(0, 12).map(([f, n]) => ({ f, n }));
  }, [programmes, a.level]);

  const pct = parseFloat(a.marks);
  const ielts = a.test === "none" ? null : toIelts(a.test, parseFloat(a.score));

  const matches = useMemo(() => {
    if (!done) return [];
    const lang = (p: ToolProgramme) => {
      const l = p.language.toLowerCase();
      if (!l) return 1; // not listed: show after the confirmed matches
      if (l.includes("english") || (a.language !== "english" && l.includes(a.language))) return 0;
      return 2;
    };
    const pool = programmes.filter((p) => p.level === a.level && (!a.field || p.field === a.field) && lang(p) < 2);
    const fits = pool.filter((p) => !a.budget || p.tuitionYear == null || p.tuitionYear <= a.budget);
    // Confirmed language first; within that, listed fees cheapest first.
    return fits.sort((x, y) => lang(x) - lang(y) || (x.tuitionYear ?? 1e9) - (y.tuitionYear ?? 1e9)).slice(0, 8);
  }, [done, programmes, a]);

  const standing = useMemo(() => {
    if (!done || !Number.isFinite(pct)) return [];
    const level = a.level === "Bachelor" ? "bachelor" : "master";
    return assess({
      level,
      marks: pct,
      ielts,
      degreeYears: 4,
      uniYears: 0,
      german: a.language === "german" ? "B2" : "none",
      french: a.language === "french" ? "B2" : "none",
    }, rules);
  }, [done, pct, ielts, a.level, a.language, rules]);

  const canNext =
    (STEPS[step] === "Marks" && Number.isFinite(pct) && pct > 0 && pct <= 100) ||
    (STEPS[step] === "English" && (a.test === "none" || Number.isFinite(parseFloat(a.score)))) ||
    !["Marks", "English"].includes(STEPS[step] ?? "");

  if (done) {
    return (
      <div className="grid gap-6">
        <Card dark>
          <p className="text-[13px]" style={{ color: "rgba(255,255,255,.7)" }}>Your profile</p>
          <p className="mt-1 font-display text-3xl font-light italic sm:text-4xl">
            {a.level === "Masters" ? "Master's" : a.level === "Bachelor" ? "Bachelor's" : a.level}
            {a.field ? ` in ${a.field}` : ""}, {a.intake}
          </p>
          <p className="mt-3 text-[14.5px]" style={{ color: "rgba(255,255,255,.85)" }}>
            {pct.toFixed(0)}% marks · {ielts != null ? `IELTS ${bandLabel(ielts)} or equal` : "no English test yet"} ·{" "}
            {a.budget ? `tuition up to ${chf(a.budget)} a year` : "no fixed tuition budget"}
          </p>
          <button type="button" onClick={() => setStep(0)} className="pill pill-glass" style={{ marginTop: "1.25rem" }}>
            Change answers <i>↺</i>
          </button>
        </Card>

        <div>
          <h2 className="font-display text-3xl font-light italic text-navy">Programmes that fit</h2>
          {matches.length === 0 ? (
            <Card className="mt-4">
              <p className="text-[15px] text-[#4A5A78]">
                No listed programme matches every answer. Try another subject or a higher budget, or{" "}
                <Link href="/courses" className="font-semibold text-navy underline decoration-[#E30510] decoration-2 underline-offset-4">browse all courses</Link>.
              </p>
            </Card>
          ) : (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {matches.map((p) => (
                <li key={p.slug}>
                  <Link href={`/courses/${p.slug}`} className="block h-full rounded-2xl bg-white p-6 transition-colors hover:border-[#092759]" style={{ border: "1px solid #E8EEF6" }}>
                    <p className="text-[12.5px] font-semibold" style={{ color: "var(--red)" }}>{p.uni}</p>
                    <p className="mt-1.5 font-display text-xl font-light italic text-navy" style={{ lineHeight: 1.2 }}>{p.name}</p>
                    <p className="mt-3 text-[13px] text-[#4A5A78]">
                      {[p.language || "Language not listed", p.duration, p.tuitionYear != null ? `${chf(p.tuitionYear)} a year` : "Fee not listed"].filter(Boolean).join(" · ")}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {standing.length > 0 && (
          <div>
            <h2 className="font-display text-3xl font-light italic text-navy">Where you stand</h2>
            <ul className="mt-4 grid gap-3">
              {standing.map((r) => (
                <li key={r.group} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-white p-5" style={{ border: "1px solid #E8EEF6" }}>
                  <div className="max-w-2xl">
                    <p className="font-semibold text-navy">{r.group}</p>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-[#4A5A78]">{r.why}</p>
                  </div>
                  <Chip v={r.verdict} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <LeadForm answers={a} pct={pct} ielts={ielts} matches={matches} />
      </div>
    );
  }

  const name = STEPS[step];
  return (
    <Card className="mx-auto w-full max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[13px] font-semibold text-[#092759]">Question {step + 1} of {STEPS.length}</p>
        <p className="text-[12.5px] text-[#6B7A94]">{name}</p>
      </div>
      <div className="mt-3 h-1 rounded-full bg-[#E8EEF6]" aria-hidden="true">
        <div className="h-1 rounded-full" style={{ width: `${((step + 1) / STEPS.length) * 100}%`, background: "var(--red)" }} />
      </div>

      <div className="mt-7 min-h-[170px]">
        {name === "Level" && (
          <Q title="What do you want to study?">
            <Segmented label="Level" value={a.level} onChange={(v) => { set("level", v); set("field", ""); }} options={[
              { value: "Bachelor", label: "Bachelor's" }, { value: "Masters", label: "Master's" }, { value: "MBA", label: "MBA" }, { value: "Doctorate", label: "PhD" },
            ]} />
          </Q>
        )}
        {name === "Subject" && (
          <Q title="Which subject area?">
            <Segmented label="Subject" value={a.field} onChange={(v) => set("field", v)} options={[{ value: "", label: "Not sure yet" }, ...fields.map(({ f }) => ({ value: f, label: f }))]} />
          </Q>
        )}
        {name === "Language" && (
          <Q title="Which languages can you study in?">
            <Segmented label="Language" value={a.language} onChange={(v) => set("language", v)} options={[
              { value: "english", label: "English only" }, { value: "german", label: "English or German" }, { value: "french", label: "English or French" },
            ]} />
          </Q>
        )}
        {name === "Budget" && (
          <Q title="How much tuition can you pay a year?" hint="Public universities charge roughly CHF 1,500–4,000 a year for most students; private schools much more. Living costs come on top.">
            <Segmented label="Budget" value={String(a.budget)} onChange={(v) => set("budget", Number(v))} options={BUDGETS.map((b) => ({ value: String(b.value), label: b.label }))} />
          </Q>
        )}
        {name === "Marks" && (
          <Q title={a.level === "Bachelor" ? "Your Class XII marks, as a percentage" : "Your Bachelor's marks, as a percentage"} hint={`With a CGPA out of 10, multiply by ${rules.cgpaFactor}.`}>
            <div className="max-w-[220px]">
              <input autoFocus type="number" inputMode="decimal" min={0} max={100} value={a.marks} onChange={(e) => set("marks", e.target.value)} className={control} aria-label="Marks as a percentage" />
            </div>
          </Q>
        )}
        {name === "English" && (
          <Q title="Your English test score">
            <div className="grid max-w-lg grid-cols-2 gap-4">
              <Label text="Test">
                <select value={a.test} onChange={(e) => set("test", e.target.value as Test | "none")} className={control}>
                  {TESTS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  <option value="none">Not taken yet</option>
                </select>
              </Label>
              <Label text="Overall score">
                <input type="number" inputMode="decimal" step="0.5" disabled={a.test === "none"} value={a.score} onChange={(e) => set("score", e.target.value)} className={control} />
              </Label>
            </div>
          </Q>
        )}
        {name === "Intake" && (
          <Q title="When do you want to start?">
            <Segmented label="Intake" value={a.intake} onChange={(v) => set("intake", v)} options={["Autumn 2027", "Spring 2028", "Autumn 2028", "Not sure"].map((v) => ({ value: v, label: v }))} />
          </Q>
        )}
      </div>

      <div className="mt-6 flex justify-between gap-3">
        <button type="button" disabled={step === 0} onClick={() => setStep((s) => s - 1)} className="pill pill-line disabled:opacity-40">
          Back
        </button>
        <button type="button" disabled={!canNext} onClick={() => setStep((s) => s + 1)} className="pill pill-dark disabled:opacity-40">
          {step === STEPS.length - 1 ? "See my results" : "Next"} <i>→</i>
        </button>
      </div>
    </Card>
  );
}

function Q({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="font-display text-2xl font-light italic text-navy sm:text-3xl">{title}</legend>
      {hint && <p className="mt-2 max-w-xl text-[13.5px] text-[#6B7A94]">{hint}</p>}
      <div className="mt-5">{children}</div>
    </fieldset>
  );
}

function LeadForm({ answers, pct, ielts, matches }: { answers: Answers; pct: number; ielts: number | null; matches: ToolProgramme[] }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", city: "" });
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const message = [
      "Profile evaluation",
      `Level: ${answers.level}${answers.field ? `, ${answers.field}` : ""}`,
      `Languages: ${answers.language}`,
      `Tuition budget: ${answers.budget ? chf(answers.budget) + " a year" : "no limit"}`,
      `Marks: ${pct.toFixed(1)}%`,
      `English: ${ielts != null ? `IELTS ${bandLabel(ielts)} or equal (${answers.test} ${answers.score})` : "no test yet"}`,
      `Intake: ${answers.intake}`,
      matches.length ? `Shortlist shown: ${matches.slice(0, 5).map((m) => `${m.name} (${m.uni})`).join("; ")}` : "",
    ].filter(Boolean).join("\n");
    try {
      const d = await apiFetch<{ message: string }>("/api/enquiries", { method: "POST", body: { ...f, country: "India", message, source: "counselling" } });
      setSent(d.message);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <Card>
        <h2 className="font-display text-2xl font-light italic text-navy">Thank you, {f.name.split(" ")[0]}.</h2>
        <p className="mt-2 text-[14.5px] text-[#4A5A78]">{sent} They will have your answers and this shortlist.</p>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="font-display text-2xl font-light italic text-navy">Get this reviewed by a counsellor, free</h2>
      <p className="mt-2 max-w-xl text-[14px] text-[#4A5A78]">We&apos;ll send your answers and shortlist with your request, so you don&apos;t have to explain it all again.</p>
      <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2" noValidate>
        <Label text="Full name"><input required autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={control} /></Label>
        <Label text="Email"><input required type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={control} /></Label>
        <Label text="Phone or WhatsApp"><input type="tel" autoComplete="tel" placeholder="+91 ..." value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className={control} /></Label>
        <Label text="City"><input autoComplete="address-level2" placeholder="e.g. Pune" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} className={control} /></Label>
        {error && <p className="text-[13px] text-[#9B0A12] sm:col-span-2" role="alert">{error}</p>}
        <div className="sm:col-span-2">
          <button type="submit" disabled={busy} className="pill pill-dark disabled:opacity-50">{busy ? "Sending…" : "Request a review"} <i>→</i></button>
        </div>
      </form>
    </Card>
  );
}
