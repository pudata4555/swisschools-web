"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { assess, DEFAULT_RULES, type Lang, type Profile, type Rules } from "@/lib/eligibility";
import { TESTS, bandLabel, toIelts, type Test } from "@/lib/scores";
import { Card, Chip, Label, Segmented, control } from "./ui";

const LANGS: { value: Lang; label: string }[] = [
  { value: "none", label: "None" },
  { value: "B1", label: "B1" },
  { value: "B2", label: "B2" },
  { value: "C1", label: "C1 or higher" },
];

export default function EligibilityChecker({ rules = DEFAULT_RULES }: { rules?: Rules }) {
  const [level, setLevel] = useState<Profile["level"]>("master");
  const [marksMode, setMarksMode] = useState<"percent" | "cgpa">("percent");
  const [marks, setMarks] = useState("72");
  const [test, setTest] = useState<Test | "none">("ielts");
  const [score, setScore] = useState("6.5");
  const [degreeYears, setDegreeYears] = useState<"3" | "4">("4");
  const [uniYears, setUniYears] = useState<"0" | "1" | "2">("0");
  const [german, setGerman] = useState<Lang>("none");
  const [french, setFrench] = useState<Lang>("none");

  const pct = marksMode === "cgpa" ? parseFloat(marks) * rules.cgpaFactor : parseFloat(marks);
  const ielts = test === "none" ? null : toIelts(test, parseFloat(score));
  const ready = Number.isFinite(pct) && pct > 0 && pct <= 100;

  const results = useMemo(
    () =>
      ready
        ? assess({
            level,
            marks: pct,
            ielts,
            degreeYears: degreeYears === "3" ? 3 : 4,
            uniYears: Number(uniYears) as 0 | 1 | 2,
            german,
            french,
          }, rules)
        : [],
    [ready, level, pct, ielts, degreeYears, uniYears, german, french, rules]
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
      <Card>
        <div className="space-y-5">
          <div>
            <p className="text-[13px] font-semibold text-[#092759]">I want to study</p>
            <div className="mt-2">
              <Segmented label="I want to study" value={level} onChange={setLevel} options={[{ value: "bachelor", label: "A Bachelor's" }, { value: "master", label: "A Master's" }]} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Label text={level === "master" ? "Bachelor's marks" : "Class XII marks"}>
              <input type="number" inputMode="decimal" step="0.01" value={marks} onChange={(e) => setMarks(e.target.value)} className={control} />
            </Label>
            <Label text="Given as">
              <select value={marksMode} onChange={(e) => { const v = e.target.value as "percent" | "cgpa"; setMarksMode(v); setMarks(v === "cgpa" ? "7.6" : "72"); }} className={control}>
                <option value="percent">Percentage</option>
                <option value="cgpa">CGPA out of 10</option>
              </select>
            </Label>
          </div>
          {marksMode === "cgpa" && ready && <p className="-mt-2 text-[12.5px] text-[#6B7A94]">Read as {pct.toFixed(1)}% (CGPA × {rules.cgpaFactor}).</p>}

          {level === "master" ? (
            <Label text="Length of your Bachelor's">
              <select value={degreeYears} onChange={(e) => setDegreeYears(e.target.value as "3" | "4")} className={control}>
                <option value="3">3 years (BSc, BCom, BA, BBA…)</option>
                <option value="4">4 years (BTech, BE…)</option>
              </select>
            </Label>
          ) : (
            <Label text="University study already completed in India">
              <select value={uniYears} onChange={(e) => setUniYears(e.target.value as "0" | "1" | "2")} className={control}>
                <option value="0">None yet</option>
                <option value="1">One year</option>
                <option value="2">Two years or more</option>
              </select>
            </Label>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Label text="English test">
              <select value={test} onChange={(e) => { const v = e.target.value as Test | "none"; setTest(v); setScore({ none: "", ielts: "6.5", toefl6: "4.5", toefl120: "90", pte: "58" }[v]); }} className={control}>
                {TESTS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                <option value="none">Not taken yet</option>
              </select>
            </Label>
            <Label text="Overall score">
              <input type="number" inputMode="decimal" step="0.5" disabled={test === "none"} value={score} onChange={(e) => setScore(e.target.value)} className={control} />
            </Label>
          </div>
          {test !== "none" && test !== "ielts" && ielts != null && <p className="-mt-2 text-[12.5px] text-[#6B7A94]">Equal to at least IELTS {bandLabel(ielts)}.</p>}

          <div className="grid grid-cols-2 gap-4">
            <Label text="German level">
              <select value={german} onChange={(e) => setGerman(e.target.value as Lang)} className={control}>
                {LANGS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </Label>
            <Label text="French level">
              <select value={french} onChange={(e) => setFrench(e.target.value as Lang)} className={control}>
                {LANGS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </Label>
          </div>
        </div>
      </Card>

      <div className="grid gap-4" aria-live="polite">
        {!ready && <Card><p className="text-[15px] text-[#4A5A78]">Enter your marks to see where you stand.</p></Card>}
        {results.map((r) => (
          <Card key={r.group}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-light italic text-navy" style={{ lineHeight: 1.15 }}>{r.group}</h2>
                <p className="mt-1 text-[12.5px] text-[#6B7A94]">{r.examples}</p>
              </div>
              <Chip v={r.verdict} />
            </div>
            <p className="mt-4 text-[14.5px] leading-relaxed text-[#4A5A78]">{r.why}</p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#092759]" style={{ borderLeft: "2px solid var(--red)", paddingLeft: "0.75rem" }}>
              <span className="font-semibold">Next: </span>{r.next}
            </p>
          </Card>
        ))}
        {ready && (
          <p className="text-[13.5px] text-[#4A5A78]">
            Want programmes, not just school types?{" "}
            <Link href="/tools/profile-evaluation" className="font-semibold text-navy underline decoration-[#E30510] decoration-2 underline-offset-4">Take the profile evaluation</Link>.
          </p>
        )}
      </div>
    </div>
  );
}
