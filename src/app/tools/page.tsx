import type { Metadata } from "next";
import Link from "next/link";
import CostCalculator from "@/components/CostCalculator";
import PageIntro from "@/components/PageIntro";

export const metadata: Metadata = {
  title: "Tools",
  description: "Free tools for students planning to study in Switzerland — cost calculator, eligibility checker, converters and comparison.",
};

const TOOLS = [
  { href: "/tools/cost-calculator", title: "Cost calculator", body: "Tuition, living costs and insurance for a year, in francs and rupees.", ready: true },
  { href: "/tools/eligibility", title: "Eligibility checker", body: "Where your marks and test scores sit against each school's entry route.", ready: true },
  { href: "/tools/cgpa-converter", title: "CGPA converter", body: "Indian CGPA as a percentage, and roughly where it sits on the Swiss 1–6 scale.", ready: true },
  { href: "/tools/english-score", title: "English score converter", body: "IELTS, TOEFL's new 1–6 scale, the old 0–120 scale and PTE, side by side.", ready: true },
  { href: "/tools/profile-evaluation", title: "Profile evaluation", body: "A few questions, then a shortlist that fits your profile.", ready: true },
  { href: "/tools/compare", title: "Compare universities", body: "Up to three institutions in one table.", ready: true },
];

export default function ToolsPage() {
  const ready = TOOLS.filter((t) => t.ready).length;

  return (
    <>
      <PageIntro label="Tools" title="Work out the numbers before you apply">
        <p>Costs, eligibility and score conversions, in the units you actually plan in. Nothing here asks you to sign up.</p>
      </PageIntro>

      {/* The cost calculator, used straight away rather than linked to */}
      <section style={{ background: "#F4F7FB", borderBlock: "1px solid #E8EEF6" }}>
        <div className="wrap py-14 lg:py-16">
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
      <section className="wrap py-14 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-light italic text-navy sm:text-3xl">All tools</h2>
          <p className="text-sm text-ink-muted">{ready} free tools, no sign-up</p>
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
          Prefer to talk it through? A counsellor can answer the same questions with you:{" "}
          <Link href="/contact" className="font-semibold text-navy underline decoration-brand decoration-2 underline-offset-4 hover:text-brand">
            book a free session
          </Link>.
        </p>
      </section>
    </>
  );
}
