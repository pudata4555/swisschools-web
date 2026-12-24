// Where an Indian applicant stands at each kind of Swiss institution.
//
// These are counselling rules of thumb, not admission rules: every school sets
// its own bar, and the swissuniversities country list decides which Indian
// school certificates are accepted for Bachelor's entry. The tool says so on
// the page.

import type { Verdict } from "@/components/tools/ui";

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

const RANK: Record<Lang, number> = { none: 0, B1: 1, B2: 2, C1: 3 };
const atLeast = (l: Lang, want: Lang) => RANK[l] >= RANK[want];

export const GROUPS = {
  federal: { group: "ETH Zurich and EPFL", examples: "The two federal institutes of technology" },
  cantonal: { group: "Cantonal universities", examples: "Zurich, Geneva, Lausanne, Basel, Bern, St.Gallen, Lucerne, Fribourg, Neuchâtel, USI Lugano" },
  uas: { group: "Universities of applied sciences", examples: "ZHAW, FHNW, HES-SO, HSLU, BFH, SUPSI and others" },
  private: { group: "Hotel and business schools", examples: "EHL, Glion, Les Roches, SHMS, César Ritz, HTMi, EU Business School" },
};

export function assess(p: Profile): Result[] {
  const e = p.ielts ?? 0;
  const noTest = p.ielts == null;
  const testNext = noTest ? "Book IELTS, TOEFL or PTE: every English-taught programme asks for one." : "";

  if (p.level === "master") {
    const federal: Result = (() => {
      const base = { ...GROUPS.federal };
      if (e < 7)
        return { ...base, verdict: "unlikely", why: "Their English-taught Master's ask for C1 English: IELTS 7.0, or TOEFL 5 (100 on the old scale).", next: testNext || "Raise your score to IELTS 7.0 before you apply." };
      if (p.marks >= 85) return { ...base, verdict: "likely", why: "Your marks are in the range these schools admit from, and your English meets their bar. Both are very selective: your degree has to match the programme's requirement profile closely.", next: "Check the programme's prerequisites course by course, and start your motivation letter early." };
      if (p.marks >= 75) return { ...base, verdict: "possible", why: "Worth applying if your degree matches the programme closely. Research, projects or a strong university can make up some of the gap.", next: "Apply alongside safer choices at a cantonal university." };
      return { ...base, verdict: "unlikely", why: "Admits here usually have first-class marks from a well-known university.", next: "Look at cantonal universities and universities of applied sciences for the same subject." };
    })();

    const cantonal: Result = (() => {
      const base = { ...GROUPS.cantonal };
      const deg = p.degreeYears === 3 ? " Most accept a 3-year degree of 180 ECTS; a few programmes ask for more." : "";
      if (e < 6) return { ...base, verdict: "unlikely", why: "Most English-taught Master's ask for at least B2–C1 English (IELTS 6.5 to 7.0)." + deg, next: testNext || "Aim for IELTS 6.5 or more." };
      if (e < 6.5) return { ...base, verdict: "possible", why: "Your English meets B2, but many programmes ask for C1." + deg, next: "Check each programme's English requirement; a retake to 6.5 or 7.0 widens your choice." };
      if (p.marks >= 70) return { ...base, verdict: "likely", why: "Your marks and English fit most English-taught Master's here." + deg, next: "Match your Bachelor's subjects to the programme's prerequisites." };
      if (p.marks >= 60) return { ...base, verdict: "possible", why: "You can apply; programmes with places to fill and those close to your degree are your best chances." + deg, next: "A strong motivation letter and relevant experience help most here." };
      return { ...base, verdict: "unlikely", why: "Marks under 60% fall below what most of these programmes accept." + deg, next: "Look at universities of applied sciences and private schools." };
    })();

    const uas: Result = (() => {
      const base = { ...GROUPS.uas };
      if (e < 6) return { ...base, verdict: "unlikely", why: "English-taught Master's here usually ask for IELTS 6.0 to 6.5.", next: testNext || "Aim for IELTS 6.5." };
      if (p.marks >= 60) return { ...base, verdict: "likely", why: "Your marks and English fit most of their English-taught Master's. Practical, industry-linked programmes.", next: "Some programmes value work experience: add internships to your CV." };
      if (p.marks >= 55) return { ...base, verdict: "possible", why: "Borderline marks; work experience and a clear career plan count here.", next: "Explain your experience and goals in your motivation letter." };
      return { ...base, verdict: "unlikely", why: "Marks under 55% are below what most accept.", next: "Private schools are the closer fit." };
    })();

    const priv: Result = (() => {
      const base = { ...GROUPS.private };
      if (e >= 6 && p.marks >= 50) return { ...base, verdict: "likely", why: "Your profile fits their Master's and MBA entry. Fees are much higher than at public universities.", next: "Compare fees and internships before you choose." };
      if (e >= 5.5 || noTest) return { ...base, verdict: "possible", why: "Several offer a pre-master's or English course first.", next: testNext || "Ask about pathway options." };
      return { ...base, verdict: "unlikely", why: "Even pathway programmes usually ask for IELTS 5.5.", next: "Improve your English score first." };
    })();

    return [federal, cantonal, uas, priv];
  }

  // Bachelor's
  const federal: Result = (() => {
    const base = { ...GROUPS.federal };
    const lang = atLeast(p.german, "C1") || atLeast(p.french, "C1");
    if (!lang)
      return { ...base, verdict: "unlikely", why: "Their Bachelor's are taught in German (ETH) or French (EPFL), and you need C1 in that language. An Indian Class XII alone also means sitting their entrance exam.", next: "Consider a Master's here after a Bachelor's in India." };
    return { ...base, verdict: "route", why: "With an Indian Class XII you sit the entrance exam (a comprehensive one at ETH). Your language level is high enough to study in it.", next: "Check the exam dates and subjects on the school's site a year ahead." };
  })();

  const cantonal: Result = (() => {
    const base = { ...GROUPS.cantonal };
    const lang = atLeast(p.german, "B2") || atLeast(p.french, "B2");
    if (p.uniYears === 0)
      return { ...base, verdict: "route", why: "Most ask for Class XII plus completed university study in India in the same subject, or an entrance exam. The swissuniversities country list sets the exact rule for your board.", next: "Most Bachelor's are taught in German, French or Italian, so plan for B2–C1 in the language." };
    if (!lang) return { ...base, verdict: "possible", why: "Your university years may meet the entry rule, but few Bachelor's here are taught in English.", next: "Look for the handful of English-taught Bachelor's, or learn the local language to B2–C1." };
    return { ...base, verdict: "likely", why: "Your completed university study and your language level fit the usual entry rule.", next: "Confirm your board and subjects on the swissuniversities country list." };
  })();

  const uas: Result = (() => {
    const base = { ...GROUPS.uas };
    if (p.marks >= 60 && (e >= 6 || atLeast(p.german, "B2") || atLeast(p.french, "B2")))
      return { ...base, verdict: "possible", why: "Some Bachelor's here are taught in English (business, tourism, some engineering); most are in the local language. Many ask for work experience or an aptitude test.", next: "Shortlist the English-taught ones and check each school's entry rules." };
    return { ...base, verdict: "unlikely", why: "Entry usually needs 60%+ in Class XII and either IELTS 6.0 or the teaching language at B2.", next: testNext || "Raise your English score or language level first." };
  })();

  const priv: Result = (() => {
    const base = { ...GROUPS.private };
    if (p.marks >= 50 && e >= 5.5) return { ...base, verdict: "likely", why: "These schools accept Indian Class XII directly for their English-taught Bachelor's. Fees and living costs are high.", next: "Compare fees, internships and campus location." };
    if (p.marks >= 50) return { ...base, verdict: "possible", why: "Your marks fit; your English needs to reach IELTS 5.5–6.0, or you start with a foundation year.", next: testNext || "Retake the test, or ask about a foundation year." };
    return { ...base, verdict: "unlikely", why: "Most ask for at least 50% in Class XII.", next: "Talk to a counsellor about foundation programmes." };
  })();

  return [federal, cantonal, uas, priv];
}
