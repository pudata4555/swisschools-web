import type { Metadata } from "next";
import Link from "next/link";
import PageIntro, { NavyCta, Stone } from "@/components/PageIntro";

export const metadata: Metadata = {
  title: "About Us",
  description: "SwisSchools helps students from India and South Asia study in Switzerland, with free, Switzerland-only guidance from shortlist to arrival.",
};

const PRINCIPLES = [
  { t: "Switzerland only", b: "We work on one country, so we know its universities, deadlines, cantons and visa rules in detail rather than in outline." },
  { t: "Plain about costs", b: "Tuition, living costs and the proof of funds are set out in francs and rupees before you apply, not after." },
  { t: "The whole journey", b: "Shortlist, applications, English tests, funding, the Type D visa and your first weeks: one counsellor follows it through." },
  { t: "Free where it counts", b: "Your account, shortlist, applications and loan help cost nothing. Paid services are named as paid, up front." },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro label="About SwisSchools" title="Your guide to studying in Switzerland">
        <p>
          Switzerland pairs world-class universities with low public tuition, English-taught Master&apos;s programmes and a
          strong job market. It also has more rules than most destinations: entry routes that differ by school, a visa that
          asks for proof of funds, and permits issued canton by canton.
        </p>
        <p>
          SwisSchools exists to make that manageable for students from India and South Asia. We help you choose programmes
          you can realistically get into, prepare applications that hold up, fund the year and arrive ready.
        </p>
      </PageIntro>

      <Stone>
        <h2 className="font-display text-3xl font-light italic text-navy">How we work</h2>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2" style={{ listStyle: "none", padding: 0 }}>
          {PRINCIPLES.map((p) => (
            <li key={p.t} className="rounded-2xl bg-white p-7" style={{ border: "1px solid #E8EEF6", borderTop: "3px solid var(--red)" }}>
              <h3 className="font-display text-2xl font-light italic text-navy">{p.t}</h3>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-ink-muted">{p.b}</p>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link className="pill pill-line" href="/students">The seven steps <i>→</i></Link>
          <Link className="pill pill-line" href="/services">Our services <i>→</i></Link>
          <Link className="pill pill-line" href="/universities">Universities we cover <i>→</i></Link>
        </div>
      </Stone>

      <NavyCta title="Let's plan your Swiss education" body="A free session covers your shortlist, the entry requirements for your marks, your costs and the visa steps." href="/contact" cta="Book free counselling" />
    </>
  );
}
