import type { Metadata } from "next";
import Link from "next/link";
import CostCalculator from "@/components/CostCalculator";

export const metadata: Metadata = {
  title: "Tools",
  description: "Free tools for students planning to study in Switzerland — cost calculator, eligibility checker, converters and comparison.",
};

const TOOLS = [
  { href: "/tools/cost-calculator", title: "Cost calculator", body: "Tuition, living costs and insurance for a year, in francs and rupees.", ready: true },
  { href: "/tools/eligibility", title: "Eligibility checker", body: "Where your marks and test scores sit against each school's entry route.", ready: false },
  { href: "/tools/cgpa-converter", title: "CGPA converter", body: "Indian percentage and CGPA against the ECTS and Swiss scales.", ready: false },
  { href: "/tools/english-score", title: "English score converter", body: "IELTS, TOEFL and PTE side by side.", ready: false },
  { href: "/tools/profile-evaluation", title: "Profile evaluation", body: "A few questions, then a shortlist that fits your profile.", ready: false },
  { href: "/tools/compare", title: "Compare universities", body: "Up to three institutions in one table.", ready: false },
];

export default function ToolsPage() {
  const ready = TOOLS.filter((t) => t.ready).length;

  return (
    <>
      <section className="bg-white">
        <div className="container-x py-12 lg:py-16">
          <span className="rule" />
          <h1 className="mt-6 max-w-3xl font-display text-4xl font-light italic leading-[1.05] text-navy sm:text-5xl">
            Work out the numbers before you apply.
          </h1>
          <p className="measure mt-5 text-[17px] leading-relaxed text-ink-muted">
            Costs, eligibility and score conversions, in the units you actually plan in. Nothing here
            asks you to sign up.
          </p>
        </div>
      </section>

      {/* The one tool that is live, used straight away rather than linked to */}
      <section className="border-y border-line bg-paper">
        <div className="container-x py-14 lg:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-light italic text-navy sm:text-3xl">Cost calculator</h2>
            <Link href="/tools/cost-calculator" className="text-sm font-semibold text-navy underline decoration-brand decoration-2 underline-offset-8 hover:text-brand">
              Open on its own page
            </Link>
          </div>
          <div className="mt-8">
            <CostCalculator />
          </div>
        </div>
      </section>

      {/* All tools, with honest status */}
      <section className="container-x py-14 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-light italic text-navy sm:text-3xl">All tools</h2>
          <p className="text-sm text-ink-muted">{ready} of {TOOLS.length} ready so far</p>
        </div>

        <ul className="mt-8 divide-y divide-line border-y border-line">
          {TOOLS.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                className="group grid gap-2 py-6 sm:grid-cols-[minmax(0,260px)_minmax(0,1fr)_auto] sm:items-baseline sm:gap-8"
              >
                <span className="font-display text-lg font-light italic text-navy group-hover:text-brand">{t.title}</span>
                <span className="text-[15px] leading-relaxed text-ink-muted">{t.body}</span>
                <span className={`text-sm font-semibold ${t.ready ? "text-brand" : "text-ink-soft"}`}>
                  {t.ready ? "Open" : "In progress"}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-ink-muted">
          The tools marked in progress are being built. In the meantime a counsellor can answer the same
          questions directly —{" "}
          <Link href="/contact" className="font-semibold text-navy underline decoration-brand decoration-2 underline-offset-4 hover:text-brand">
            book a free session
          </Link>.
        </p>
      </section>
    </>
  );
}
