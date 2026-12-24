"use client";

import { useState } from "react";
import { Card, Label, Segmented, control } from "./ui";

type Scale = "percent" | "cgpa10" | "cgpa4";

const SCALES: { value: Scale; label: string; max: number; pass: number }[] = [
  { value: "percent", label: "Percentage", max: 100, pass: 40 },
  { value: "cgpa10", label: "CGPA out of 10", max: 10, pass: 5 },
  { value: "cgpa4", label: "CGPA out of 4", max: 4, pass: 2 },
];

const n = (v: string) => {
  const x = parseFloat(v);
  return Number.isFinite(x) ? x : NaN;
};

/** Swiss grades run 1–6 with 4 as the pass mark. Passing marks map linearly onto 4–6. */
function swissGrade(mark: number, pass: number, max: number): number | null {
  if (!(max > pass) || mark < pass) return null;
  return Math.min(6, 4 + (2 * (mark - pass)) / (max - pass));
}

function reading(g: number | null): string {
  if (g == null) return "Below the pass mark you entered.";
  if (g >= 5.5) return "Excellent. In the range ETH Zurich and EPFL admit from.";
  if (g >= 5) return "Very good. Competitive for most Master's at cantonal universities.";
  if (g >= 4.5) return "Good. Fits many programmes at universities of applied sciences and some cantonal ones.";
  return "A pass. Private schools and some applied-sciences programmes are the closer fit.";
}

export default function CgpaConverter() {
  const [scale, setScale] = useState<Scale>("cgpa10");
  const [mark, setMark] = useState("7.8");
  const meta = SCALES.find((s) => s.value === scale)!;
  const [pass, setPass] = useState(String(meta.pass));
  const m = n(mark);
  const p = n(pass);
  const valid = Number.isFinite(m) && m >= 0 && m <= meta.max && Number.isFinite(p) && p > 0 && p < meta.max;

  const switchScale = (s: Scale) => {
    const next = SCALES.find((x) => x.value === s)!;
    setScale(s);
    setPass(String(next.pass));
    setMark({ percent: "72", cgpa10: "7.8", cgpa4: "3.2" }[s]);
  };

  const pct =
    scale === "percent"
      ? [{ k: "Percentage", v: m }]
      : scale === "cgpa10"
        ? [
            { k: "× 9.5 (CBSE and many universities)", v: m * 9.5 },
            { k: "× 10", v: m * 10 },
            { k: "(CGPA − 0.75) × 10 (AICTE)", v: (m - 0.75) * 10 },
          ]
        : [{ k: "CGPA ÷ 4 × 100", v: (m / 4) * 100 }];

  const g = valid ? swissGrade(m, p, meta.max) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Card>
        <div className="space-y-5">
          <div>
            <p className="text-[13px] font-semibold text-[#092759]">How your marks are given</p>
            <div className="mt-2">
              <Segmented label="How your marks are given" value={scale} onChange={switchScale} options={SCALES.map((s) => ({ value: s.value, label: s.label }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Label text="Your mark" hint={`out of ${meta.max}`}>
              <input type="number" inputMode="decimal" step="0.01" min={0} max={meta.max} value={mark} onChange={(e) => setMark(e.target.value)} className={control} />
            </Label>
            <Label text="Pass mark" hint="on your marksheet">
              <input type="number" inputMode="decimal" step="0.01" min={0} max={meta.max} value={pass} onChange={(e) => setPass(e.target.value)} className={control} />
            </Label>
          </div>
          {!valid && <p className="text-[13px] text-[#9B0A12]">Enter a mark between 0 and {meta.max}, and a pass mark below {meta.max}.</p>}
        </div>
      </Card>

      <Card dark>
        <p className="text-[13px]" style={{ color: "rgba(255,255,255,.7)" }}>Approximate Swiss grade, on the 1–6 scale</p>
        <p className="mt-1 font-display text-5xl font-light italic">{valid && g != null ? g.toFixed(2) : "—"}</p>
        <p className="mt-3 max-w-md text-[14.5px]" style={{ color: "rgba(255,255,255,.85)" }}>{valid ? reading(g) : "Enter your marks to see the result."}</p>
        {valid && (
          <dl className="mt-6 grid gap-y-3 border-t pt-5" style={{ borderColor: "rgba(255,255,255,.15)" }}>
            {pct.map((r) => (
              <div key={r.k} className="flex items-baseline justify-between gap-4">
                <dt className="text-[13px]" style={{ color: "rgba(255,255,255,.7)" }}>{r.k}</dt>
                <dd className="text-xl font-semibold">{Math.max(0, r.v).toFixed(1)}%</dd>
              </div>
            ))}
          </dl>
        )}
      </Card>
    </div>
  );
}
