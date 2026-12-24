"use client";

import { useState } from "react";
import { BANDS, TESTS, bandLabel, equivalents, toIelts, type Test } from "@/lib/scores";
import { Card, Label, Segmented, control } from "./ui";

export default function EnglishConverter() {
  const [test, setTest] = useState<Test>("ielts");
  const [raw, setRaw] = useState("6.5");
  const meta = TESTS.find((t) => t.value === test)!;
  const score = parseFloat(raw);
  const inRange = Number.isFinite(score) && score >= meta.min && score <= meta.max;
  const band = inRange ? toIelts(test, score) : null;
  const eq = band != null ? equivalents(band) : null;

  const switchTest = (t: Test) => {
    setTest(t);
    setRaw({ ielts: "6.5", toefl6: "4.5", toefl120: "90", pte: "58" }[t]);
  };

  const cells = eq
    ? [
        { k: "IELTS Academic", v: bandLabel(eq.ielts) },
        { k: "TOEFL iBT, new scale", v: eq.toefl6.toFixed(1) },
        { k: "TOEFL iBT, 0–120", v: `${eq.toefl120}+` },
        { k: "PTE Academic", v: eq.pte != null ? `${eq.pte}+` : "—" },
        { k: "CEFR level", v: eq.cefr },
      ]
    : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Card>
        <div className="space-y-5">
          <div>
            <p className="text-[13px] font-semibold text-[#092759]">Your test</p>
            <div className="mt-2">
              <Segmented label="Your test" value={test} onChange={switchTest} options={TESTS.map((t) => ({ value: t.value, label: t.label }))} />
            </div>
          </div>
          <Label text="Your overall score" hint={meta.hint}>
            <input
              type="number"
              inputMode="decimal"
              min={meta.min}
              max={meta.max}
              step={meta.step}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              className={control}
            />
          </Label>
          {!inRange && raw !== "" && <p className="text-[13px] text-[#9B0A12]">Enter a score between {meta.min} and {meta.max}.</p>}
          {inRange && band == null && <p className="text-[13px] text-[#9B0A12]">That score is below the published comparison tables.</p>}
        </div>
      </Card>

      <Card dark>
        <p className="text-[13px]" style={{ color: "rgba(255,255,255,.7)" }}>Equal to at least</p>
        {eq ? (
          <>
            <p className="mt-1 font-display text-5xl font-light italic">IELTS {bandLabel(eq.ielts)}</p>
            <dl className="mt-6 grid gap-x-6 gap-y-4 border-t pt-5 sm:grid-cols-2" style={{ borderColor: "rgba(255,255,255,.15)" }}>
              {cells.map((c) => (
                <div key={c.k}>
                  <dt className="text-[12.5px]" style={{ color: "rgba(255,255,255,.65)" }}>{c.k}</dt>
                  <dd className="mt-0.5 text-xl font-semibold">{c.v}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="mt-2 text-[15px]" style={{ color: "rgba(255,255,255,.8)" }}>Enter a score to see what it equals on the other tests.</p>
        )}
      </Card>

      <div className="lg:col-span-2">
        <Card>
          <h2 className="font-display text-2xl font-light italic text-navy">Full comparison table</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[14px]">
              <thead>
                <tr className="text-[12.5px] text-[#6B7A94]">
                  <th className="py-2 pr-4 font-semibold">IELTS</th>
                  <th className="py-2 pr-4 font-semibold">TOEFL 1–6</th>
                  <th className="py-2 pr-4 font-semibold">TOEFL 0–120</th>
                  <th className="py-2 pr-4 font-semibold">PTE Academic</th>
                  <th className="py-2 font-semibold">CEFR</th>
                </tr>
              </thead>
              <tbody>
                {BANDS.map((b) => {
                  const r = equivalents(b);
                  const on = eq?.ielts === b;
                  return (
                    <tr key={b} className="border-t border-[#E8EEF6]" style={on ? { background: "#FCE8E9" } : undefined}>
                      <td className="py-2 pr-4 font-semibold text-[#092759]">{bandLabel(b)}</td>
                      <td className="py-2 pr-4">{r.toefl6.toFixed(1)}</td>
                      <td className="py-2 pr-4">{r.toefl120}+</td>
                      <td className="py-2 pr-4">{r.pte != null ? `${r.pte}+` : "—"}</td>
                      <td className="py-2">{r.cefr}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
