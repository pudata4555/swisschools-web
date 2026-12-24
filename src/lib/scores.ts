// English test score equivalences, from the test owners' own published tables.
//
// TOEFL iBT 1–6 against IELTS and against the 0–120 scale: ETS score-scale
// update for institutions (tests from 21 January 2026 report 1–6).
// PTE Academic against IELTS: Pearson's published minimum score per band.
// CEFR: IELTS, ETS and Pearson's own CEFR alignments.

export type Test = "ielts" | "toefl6" | "toefl120" | "pte";

export const TESTS: { value: Test; label: string; min: number; max: number; step: number; hint: string }[] = [
  { value: "ielts", label: "IELTS Academic", min: 1, max: 9, step: 0.5, hint: "Band 1 to 9" },
  { value: "toefl6", label: "TOEFL iBT (new scale)", min: 1, max: 6, step: 0.5, hint: "1 to 6, tests from 21 Jan 2026" },
  { value: "toefl120", label: "TOEFL iBT (0–120)", min: 0, max: 120, step: 1, hint: "Tests before 21 Jan 2026" },
  { value: "pte", label: "PTE Academic", min: 10, max: 90, step: 1, hint: "10 to 90" },
];

/** IELTS band → TOEFL iBT total on the 1–6 scale (ETS). */
const IELTS_TO_TOEFL6: [number, number][] = [
  [9, 6], [8.5, 6], [8, 6], [7.5, 5.5], [7, 5], [6.5, 4.5], [6, 4], [5.5, 3.5], [5, 2.5], [4.5, 2], [4, 1.5],
];

/** TOEFL 1–6 total → the lowest 0–120 total in that band (ETS). */
const TOEFL6_TO_120: [number, number][] = [
  [6, 114], [5.5, 107], [5, 95], [4.5, 86], [4, 72], [3.5, 58], [3, 44], [2.5, 34], [2, 24], [1.5, 12], [1, 0],
];

/** IELTS band → Pearson's minimum PTE Academic score for it. */
const IELTS_TO_PTE: [number, number][] = [
  [9, 90], [8.5, 86], [8, 79], [7.5, 71], [7, 63], [6.5, 55], [6, 47], [5.5, 39], [5, 31], [4.5, 24],
];

export const BANDS = IELTS_TO_TOEFL6.map(([b]) => b);

function cefrFromIelts(b: number): string {
  if (b >= 8.5) return "C2";
  if (b >= 7) return "C1";
  if (b >= 5.5) return "B2";
  if (b >= 4) return "B1";
  return "A2";
}

function toefl6To120(t: number): number {
  return TOEFL6_TO_120.find(([s]) => t >= s)?.[1] ?? 0;
}

function toefl120To6(score: number): number {
  return TOEFL6_TO_120.find(([, min]) => score >= min)?.[0] ?? 1;
}

/** The IELTS band a score is at least equal to, or null when it is below the tables. */
export function toIelts(test: Test, score: number): number | null {
  if (!Number.isFinite(score)) return null;
  switch (test) {
    case "ielts":
      return Math.floor(score * 2) / 2;
    case "toefl6": {
      // Several IELTS bands share TOEFL 6; take the lowest, so the result never overstates.
      const reached = IELTS_TO_TOEFL6.filter(([, t]) => score >= t);
      if (!reached.length) return null;
      const top = Math.max(...reached.map(([, t]) => t));
      return Math.min(...reached.filter(([, t]) => t === top).map(([b]) => b));
    }
    case "toefl120":
      return toIelts("toefl6", toefl120To6(score));
    case "pte":
      return IELTS_TO_PTE.find(([, min]) => score >= min)?.[0] ?? null;
  }
}

export type Equivalents = { ielts: number; toefl6: number; toefl120: number; pte: number | null; cefr: string };

export function equivalents(ielts: number): Equivalents {
  const t6 = IELTS_TO_TOEFL6.find(([b]) => b <= ielts)?.[1] ?? 1;
  return {
    ielts,
    toefl6: t6,
    toefl120: toefl6To120(t6),
    pte: IELTS_TO_PTE.find(([b]) => b <= ielts)?.[1] ?? null,
    cefr: cefrFromIelts(ielts),
  };
}

export function bandLabel(b: number): string {
  return b.toFixed(1);
}
