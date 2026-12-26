import type { Metadata } from "next";
import Link from "next/link";
import { loadServices } from "@/lib/services";
import PageIntro, { NavyCta, Stone } from "@/components/PageIntro";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Services",
  description:
    "Admissions, English test preparation, visa interview practice, education loans, accommodation, insurance and banking: everything we help students with.",
};

export default async function ServicesPage() {
  const SERVICES = await loadServices();
  return (
    <>
      <PageIntro label="Services" title="Everything between a shortlist and a Swiss bank account">
        <p>
          Studying in Switzerland is a sequence, and most of it has a deadline attached. These are the parts we take on with
          you. Your account, shortlist, applications and loan help are free. English test classes, visa filing help and mock
          interviews are paid, and a counsellor will tell you the price before you start.
        </p>
      </PageIntro>

      <Stone>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" style={{ listStyle: "none", padding: 0 }}>
          {SERVICES.map((s) => (
            <li key={s.slug}>
              <Link href={`/services/${s.slug}`} className="group flex h-full flex-col rounded-2xl bg-white p-7" style={{ border: "1px solid #E8EEF6" }}>
                <h2 className="font-display text-2xl font-light italic text-navy group-hover:text-brand">{s.title}</h2>
                <p className="mt-2 text-[14px] font-semibold text-navy/80">{s.tagline}</p>
                <p className="mt-3 flex-1 text-[14.5px] leading-relaxed text-ink-muted">{s.intro.split(". ").slice(0, 2).join(". ")}.</p>
                <span className="mt-5 text-[13.5px] font-semibold" style={{ color: "var(--red)" }}>What this covers ↗</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8"><Link className="pill pill-line" href="/students">See them as seven steps <i>→</i></Link></div>
      </Stone>

      <NavyCta title="Not sure which of these you need?" body="Most students need four or five of them, in an order that depends on their intake. A counsellor can map it against your dates in one conversation." href="/contact" cta="Book free counselling" />
    </>
  );
}
