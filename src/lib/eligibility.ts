// Where an Indian applicant stands at each kind of Swiss institution.
//
// These are counselling rules of thumb, not admission rules: every school sets
// its own bar, and the swissuniversities country list decides which Indian
// school certificates are accepted for Bachelor's entry. The tool says so on
// the page.
//
// Every number the verdicts turn on is in `Rules`. The defaults below are the
// starting point; admins change them under Admin → Tool thresholds, and the
// saved set (site text key `tools.rules`) replaces them on the tool pages.

import type { Verdict } from "@/components/tools/ui";
import { bandLabel, equivalents } from "@/lib/scores";

export type Lang = "none" | "B1" | "B2" | "C1";

export type Profile = {
  level: "bachelor" | "master";
  marks: number; // percentage
  ielts: number | null; // IELTS-equivalent band, null when no test yet
  degreeYears: 3 | 4; // Master's applicants
  uniYears: 0 | 1 | 2; // Bachelor's applicants: completed university years in India
  german: Lang;
  french: Lang;
};

export type Result = { group: string; examples: string; verdict: Verdict; why: string; next: string };

export type Rules = {
  /** CGPA out of 10 × this = percentage. */
  cgpaFactor: number;
  master: {
    federal: { ielts: number; likely: number; possible: number };
    cantonal: { ieltsMin: number; ieltsFull: number; likely: number; possible: number };
    uas: { ielts: number; likely: number; possible: number };
    private: { ielts: number; marks: number; pathwayIelts: number };
  };
  bachelor: {
    federal: { lang: Lang };
    cantonal: { lang: Lang };
    uas: { marks: number; ielts: number; lang: Lang };
    private: { marks: number; ielts: number };
  };
  /** Set when a counsellor signs the numbers off in the admin. */
  reviewedBy?: string | null;
  reviewedAt?: string | null;
};

export const DEFAULT_RULES: Rules = {
  cgpaFactor: 9.5,
  master: {
    federal: { ielts: 7, likely: 85, possible: 75 },
    cantonal: { ieltsMin: 6, ieltsFull: 6.5, likely: 70, possible: 60 },
    uas: { ielts: 6, likely: 60, possible: 55 },
    private: { ielts: 6, marks: 50, pathwayIelts: 5.5 },
  },
  bachelor: {
    federal: { lang: "C1" },
    cantonal: { lang: "B2" },
    uas: { marks: 60, ielts: 6, lang: "B2" },
    private: { marks: 50, ielts: 5.5 },
  },
  reviewedBy: null,
  reviewedAt: null,
};

export const RULES_KEY = "tools.rules";

const LANGS: Lang[] = ["none", "B1", "B2", "C1"];
const num = (v: unknown, fallback: number, min: number, max: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};
const lang = (v: unknown, fallback: Lang): Lang => (LANGS.includes(v as Lang) ? (v as Lang) : fallback);

/**
 * Reads a saved rule set, keeping a default for anything missing or out of
 * range, so a half-filled or damaged save can never break the tools.
 */
export function parseRules(text: string | null | undefined): Rules {
  let raw: Record<string, unknown> = {};
  try {
    raw = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    return DEFAULT_RULES;
  }
  const d = DEFAULT_RULES;
  const g = (path: string[]): unknown => path.reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), raw);
  const pct = (path: string[], f: number) => num(g(path), f, 0, 100);
  const band = (path: string[], f: number) => num(g(path), f, 0, 9);
  return {
    cgpaFactor: num(g(["cgpaFactor"]), d.cgpaFactor, 5, 10),
    master: {
      federal: { ielts: band(["master", "federal", "ielts"], d.master.federal.ielts), likely: pct(["master", "federal", "likely"], d.master.federal.likely), possible: pct(["master", "federal", "possible"], d.master.federal.possible) },
      cantonal: {
        ieltsMin: band(["master", "cantonal", "ieltsMin"], d.master.cantonal.ieltsMin),
        ieltsFull: band(["master", "cantonal", "ieltsFull"], d.master.cantonal.ieltsFull),
        likely: pct(["master", "cantonal", "likely"], d.master.cantonal.likely),
        possible: pct(["master", "cantonal", "possible"], d.master.cantonal.possible),
      },
      uas: { ielts: band(["master", "uas", "ielts"], d.master.uas.ielts), likely: pct(["master", "uas", "likely"], d.master.uas.likely), possible: pct(["master", "uas", "possible"], d.master.uas.possible) },
      private: { ielts: band(["master", "private", "ielts"], d.master.private.ielts), marks: pct(["master", "private", "marks"], d.master.private.marks), pathwayIelts: band(["master", "private", "pathwayIelts"], d.master.private.pathwayIelts) },
    },
    bachelor: {
      federal: { lang: lang(g(["bachelor", "federal", "lang"]), d.bachelor.federal.lang) },
      cantonal: { lang: lang(g(["bachelor", "cantonal", "lang"]), d.bachelor.cantonal.lang) },
      uas: { marks: pct(["bachelor", "uas", "marks"], d.bachelor.uas.marks), ielts: band(["bachelor", "uas", "ielts"], d.bachelor.uas.ielts), lang: lang(g(["bachelor", "uas", "lang"]), d.bachelor.uas.lang) },
      private: { marks: pct(["bachelor", "private", "marks"], d.bachelor.private.marks), ielts: band(["bachelor", "private", "ielts"], d.bachelor.private.ielts) },
    },
    reviewedBy: typeof raw.reviewedBy === "string" ? raw.reviewedBy : null,
    reviewedAt: typeof raw.reviewedAt === "string" ? raw.reviewedAt : null,
  };
}

const RANK: Record<Lang, number> = { none: 0, B1: 1, B2: 2, C1: 3 };
const atLeast = (l: Lang, want: Lang) => RANK[l] >= RANK[want];

export const GROUPS = {
  federal: { group: "ETH Zurich and EPFL", examples: "The two federal institutes of technology" },
  cantonal: { group: "Cantonal universities", examples: "Zurich, Geneva, Lausanne, Basel, Bern, St.Gallen, Lucerne, Fribourg, Neuchâtel, USI Lugano" },
  uas: { group: "Universities of applied sciences", examples: "ZHAW, FHNW, HES-SO, HSLU, BFH, SUPSI and others" },
  private: { group: "Hotel and business schools", examples: "EHL, Glion, Les Roches, SHMS, César Ritz, HTMi, EU Business School" },
};

/** "IELTS 7.0 (TOEFL 5, or 100 on the old scale)" */
function ieltsText(b: number) {
  const e = equivalents(b);
  return `IELTS ${bandLabel(b)} (TOEFL ${e.toefl6}, or ${e.toefl120} on the old scale)`;
}
const pctText = (n: number) => `${n}%`;
const langText = (l: Lang) => (l === "none" ? "any level" : l);

export function assess(p: Profile, rules: Rules = DEFAULT_RULES): Result[] {
  const e = p.ielts ?? 0;
  const noTest = p.ielts == null;
  const testNext = noTest ? "Book IELTS, TOEFL or PTE: every English-taught programme asks for one." : "";

  if (p.level === "master") {
    const R = rules.master;
    const federal: Result = (() => {
      const base = { ...GROUPS.federal };
      const r = R.federal;
      if (e < r.ielts)
        return { ...base, verdict: "unlikely", why: `Their English-taught Master's ask for C1 English: ${ieltsText(r.ielts)}.`, next: testNext || `Raise your score to IELTS ${bandLabel(r.ielts)} before you apply.` };
      if (p.marks >= r.likely) return { ...base, verdict: "likely", why: "Your marks are in the range these schools admit from, and your English meets their bar. Both are very selective: your degree has to match the programme's requirement profile closely.", next: "Check the programme's prerequisites course by course, and start your motivation letter early." };
      if (p.marks >= r.possible) return { ...base, verdict: "possible", why: "Worth applying if your degree matches the programme closely. Research, projects or a strong university can make up some of the gap.", next: "Apply alongside safer choices at a cantonal university." };
      return { ...base, verdict: "unlikely", why: `Admits here usually have first-class marks (${pctText(r.possible)} or more) from a well-known university.`, next: "Look at cantonal universities and universities of applied sciences for the same subject." };
    })();

    const cantonal: Result = (() => {
      const base = { ...GROUPS.cantonal };
      const r = R.cantonal;
      const deg = p.degreeYears === 3 ? " Most accept a 3-year degree of 180 ECTS; a few programmes ask for more." : "";
      if (e < r.ieltsMin) return { ...base, verdict: "unlikely", why: `Most English-taught Master's ask for at least IELTS ${bandLabel(r.ieltsMin)}, and many for ${bandLabel(r.ieltsFull)} or more.` + deg, next: testNext || `Aim for IELTS ${bandLabel(r.ieltsFull)} or more.` };
      if (e < r.ieltsFull) return { ...base, verdict: "possible", why: `Your English meets the lower bar, but many programmes ask for IELTS ${bandLabel(r.ieltsFull)}.` + deg, next: `Check each programme's English requirement; a retake to ${bandLabel(r.ieltsFull)} or more widens your choice.` };
      if (p.marks >= r.likely) return { ...base, verdict: "likely", why: "Your marks and English fit most English-taught Master's here." + deg, next: "Match your Bachelor's subjects to the programme's prerequisites." };
      if (p.marks >= r.possible) return { ...base, verdict: "possible", why: "You can apply; programmes with places to fill and those close to your degree are your best chances." + deg, next: "A strong motivation letter and relevant experience help most here." };
      return { ...base, verdict: "unlikely", why: `Marks under ${pctText(r.possible)} fall below what most of these programmes accept.` + deg, next: "Look at universities of applied sciences and private schools." };
    })();

    const uas: Result = (() => {
      const base = { ...GROUPS.uas };
      const r = R.uas;
      if (e < r.ielts) return { ...base, verdict: "unlikely", why: `English-taught Master's here usually ask for IELTS ${bandLabel(r.ielts)} or more.`, next: testNext || `Aim for IELTS ${bandLabel(r.ielts)} or more.` };
      if (p.marks >= r.likely) return { ...base, verdict: "likely", why: "Your marks and English fit most of their English-taught Master's. Practical, industry-linked programmes.", next: "Some programmes value work experience: add internships to your CV." };
      if (p.marks >= r.possible) return { ...base, verdict: "possible", why: "Borderline marks; work experience and a clear career plan count here.", next: "Explain your experience and goals in your motivation letter." };
      return { ...base, verdict: "unlikely", why: `Marks under ${pctText(r.possible)} are below what most accept.`, next: "Private schools are the closer fit." };
    })();

    const priv: Result = (() => {
      const base = { ...GROUPS.private };
      const r = R.private;
      if (e >= r.ielts && p.marks >= r.marks) return { ...base, verdict: "likely", why: "Your profile fits their Master's and MBA entry. Fees are much higher than at public universities.", next: "Compare fees and internships before you choose." };
      if (e >= r.pathwayIelts || noTest) return { ...base, verdict: "possible", why: "Several offer a pre-master's or English course first.", next: testNext || "Ask about pathway options." };
      return { ...base, verdict: "unlikely", why: `Even pathway programmes usually ask for IELTS ${bandLabel(r.pathwayIelts)}.`, next: "Improve your English score first." };
    })();

    return [federal, cantonal, uas, priv];
  }

  // Bachelor's
  const R = rules.bachelor;
  const federal: Result = (() => {
    const base = { ...GROUPS.federal };
    const want = R.federal.lang;
    const ok = atLeast(p.german, want) || atLeast(p.french, want);
    if (!ok)
      return { ...base, verdict: "unlikely", why: `Their Bachelor's are taught in German (ETH) or French (EPFL), and you need ${langText(want)} in that language. An Indian Class XII alone also means sitting their entrance exam.`, next: "Consider a Master's here after a Bachelor's in India." };
    return { ...base, verdict: "route", why: "With an Indian Class XII you sit the entrance exam (a comprehensive one at ETH). Your language level is high enough to study in it.", next: "Check the exam dates and subjects on the school's site a year ahead." };
  })();

  const cantonal: Result = (() => {
    const base = { ...GROUPS.cantonal };
    const want = R.cantonal.lang;
    const ok = atLeast(p.german, want) || atLeast(p.french, want);
    if (p.uniYears === 0)
      return { ...base, verdict: "route", why: "Most ask for Class XII plus completed university study in India in the same subject, or an entrance exam. The swissuniversities country list sets the exact rule for your board.", next: `Most Bachelor's are taught in German, French or Italian, so plan for ${langText(want)} or more in the language.` };
    if (!ok) return { ...base, verdict: "possible", why: "Your university years may meet the entry rule, but few Bachelor's here are taught in English.", next: `Look for the handful of English-taught Bachelor's, or learn the local language to ${langText(want)}.` };
    return { ...base, verdict: "likely", why: "Your completed university study and your language level fit the usual entry rule.", next: "Confirm your board and subjects on the swissuniversities country list." };
  })();

  const uas: Result = (() => {
    const base = { ...GROUPS.uas };
    const r = R.uas;
    if (p.marks >= r.marks && (e >= r.ielts || atLeast(p.german, r.lang) || atLeast(p.french, r.lang)))
      return { ...base, verdict: "possible", why: "Some Bachelor's here are taught in English (business, tourism, some engineering); most are in the local language. Many ask for work experience or an aptitude test.", next: "Shortlist the English-taught ones and check each school's entry rules." };
    return { ...base, verdict: "unlikely", why: `Entry usually needs ${pctText(r.marks)}+ in Class XII and either IELTS ${bandLabel(r.ielts)} or the teaching language at ${langText(r.lang)}.`, next: testNext || "Raise your English score or language level first." };
  })();

  const priv: Result = (() => {
    const base = { ...GROUPS.private };
    const r = R.private;
    if (p.marks >= r.marks && e >= r.ielts) return { ...base, verdict: "likely", why: "These schools accept Indian Class XII directly for their English-taught Bachelor's. Fees and living costs are high.", next: "Compare fees, internships and campus location." };
    if (p.marks >= r.marks) return { ...base, verdict: "possible", why: `Your marks fit; your English needs to reach IELTS ${bandLabel(r.ielts)}, or you start with a foundation year.`, next: testNext || "Retake the test, or ask about a foundation year." };
    return { ...base, verdict: "unlikely", why: `Most ask for at least ${pctText(r.marks)} in Class XII.`, next: "Talk to a counsellor about foundation programmes." };
  })();

  return [federal, cantonal, uas, priv];
}
