import type { Metadata } from "next";
import Link from "next/link";
import { getUniversities, getCourses } from "@/lib/api";
import { getSiteText, textReader } from "@/lib/site-text";

export const metadata: Metadata = {
  title: "Students",
  description:
    "Your route to studying in Switzerland, step by step: choose a programme, check you are eligible, apply, fund it and get your student visa.",
};

export const revalidate = 300;

const STEPS = [
  {
    t: "Create your account",
    b: "Free, and it takes a minute. Your shortlist, documents and applications then live in one place instead of across a dozen email threads.",
    href: "/register",
    cta: "Sign up",
  },
  {
    t: "Choose a programme",
    b: "Filter by subject, level, language and budget until the list is short enough to act on.",
    href: "/courses",
    cta: "Find a programme",
  },
  {
    t: "Check you are eligible",
    b: "Match your marks and English score against what each university asks for, before you pay an application fee.",
    href: "/tools",
    cta: "Open the tools",
  },
  {
    t: "Submit your application",
    b: "Upload transcripts, certificates and your passport once, then reuse them across every application and track each decision.",
    href: "/dashboard",
    cta: "Your dashboard",
  },
  {
    t: "Fund your studies",
    b: "Scholarships, education loans and the costs set out in both francs and rupees, so you know the real total.",
    href: "/scholarships",
    cta: "See scholarships",
  },
  {
    t: "Get your student visa",
    b: "The Type D student visa and residence permit in order, including the proof of funds the consulate expects.",
    href: "/guides",
    cta: "Read the guide",
  },
];

const EXPLORE = [
  { t: "Scholarships", b: "Merit awards from the universities and the Swiss government.", href: "/scholarships" },
  { t: "Tools", b: "Cost calculator, eligibility checker and score converters.", href: "/tools" },
  { t: "Guides", b: "Entry requirements, living costs and the visa, written for South Asia.", href: "/guides" },
  { t: "Courses", b: "Every programme on the platform, filtered how you like.", href: "/courses" },
];

function Leaf() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19c0-7 5-12 14-13-1 9-6 13-14 13z" />
      <path d="M5 19c3-4 6-6 10-8" />
    </svg>
  );
}

export default async function StudentsPage() {
  const [universities, { total }, siteText] = await Promise.all([
    getUniversities(60),
    getCourses(1),
    getSiteText(),
  ]);
  const t = textReader(siteText);
  const steps = STEPS.map((s, i) => ({
    ...s,
    t: t(`students.step${i + 1}.title`),
    b: t(`students.step${i + 1}.body`),
  }));

  return (
    <>
      <section className="band" style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <div className="intro">
            <p className="eyebrow"><Leaf /> {t("students.eyebrow")}</p>
            <h2 className="serif">{t("students.title")}</h2>
            <p>
              {t("students.intro", {
                programmes: total > 0 ? total.toLocaleString() : "Swiss",
                institutions: universities.length > 0 ? universities.length : "many",
              })}
            </p>
          </div>
        </div>
      </section>

      {/* THE SIX STEPS */}
      <section className="band" style={{ paddingTop: "2rem" }}>
        <div className="wrap">
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "1.1rem" }}>
            {steps.map((s, i) => (
              <li key={s.t}>
                <div className="panel" style={{ padding: "1.6rem 1.75rem" }}>
                  <div className="grid gap-5 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto] sm:items-center">
                    <span
                      className="font-display text-3xl font-light italic"
                      style={{ color: "var(--red)" }}
                      aria-hidden="true"
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="font-display text-xl font-light italic text-navy sm:text-2xl">{s.t}</h3>
                      <p className="mt-1.5 text-[14px] leading-relaxed text-ink-muted">{s.b}</p>
                    </div>
                    <Link className="pill pill-line" href={s.href}>
                      {s.cta} <i>↗</i>
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* EXPLORE */}
      <section className="band" style={{ background: "var(--paper, #F6F6F7)" }}>
        <div className="wrap">
          <div className="intro">
            <p className="eyebrow"><Leaf /> {t("students.explore.eyebrow")}</p>
            <h2 className="serif">{t("students.explore.title")}</h2>
          </div>
          <div className="tiles" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
            {EXPLORE.map((e) => (
              <Link
                key={e.href}
                href={e.href}
                className="panel group"
                style={{ padding: "1.75rem", minHeight: 0, display: "block" }}
              >
                <h3 className="font-display text-xl font-light italic text-navy group-hover:text-brand">{e.t}</h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-ink-muted">{e.b}</p>
                <span className="mt-4 inline-block text-[12px] font-semibold text-brand">Explore ↗</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-band">
        <div className="wrap">
          <h2 className="serif">{t("students.cta.title")}</h2>
          <p>{t("students.cta.body")}</p>
          <Link className="pill pill-glass" href="/contact">
            {t("students.cta.button")} <i>↗</i>
          </Link>
        </div>
      </section>
    </>
  );
}
