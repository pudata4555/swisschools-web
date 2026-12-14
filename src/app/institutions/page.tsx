import type { Metadata } from "next";
import Link from "next/link";
import { getUniversities } from "@/lib/api";

export const metadata: Metadata = {
  title: "Institutions",
  description:
    "For Swiss universities, universities of applied sciences and hospitality schools: list your programmes on SwisSchools and reach students in India and South Asia.",
};

export const revalidate = 300;

const POINTS = [
  {
    t: "Reach students in India and South Asia",
    b: "Our audience is students applying to Switzerland from the subcontinent, with the costs shown in both francs and rupees.",
  },
  {
    t: "Your programmes, accurately listed",
    b: "Each programme carries its level, language, duration and tuition. Where a figure is missing, we say so rather than estimating it.",
  },
  {
    t: "Applications that arrive complete",
    b: "Students prepare documents against your stated entry requirements before they apply, which cuts the back-and-forth on incomplete files.",
  },
];

export default async function InstitutionsPage() {
  const universities = await getUniversities(60);

  return (
    <section className="band">
      <div className="wrap">
        <div className="intro">
          <p className="eyebrow">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 19c0-7 5-12 14-13-1 9-6 13-14 13z" />
              <path d="M5 19c3-4 6-6 10-8" />
            </svg>{" "}
            Institutions
          </p>
          <h2 className="serif">List your programmes where students are already looking</h2>
          <p>
            For Swiss universities, universities of applied sciences and hospitality schools.
            {universities.length > 0
              ? ` ${universities.length} institutions are on the platform today.`
              : ""}
          </p>
        </div>

        <div className="tiles" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>
          {POINTS.map((p) => (
            <article key={p.t} className="panel" style={{ padding: "1.75rem", minHeight: 0 }}>
              <h3 className="font-display text-xl font-light italic text-navy">{p.t}</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">{p.b}</p>
            </article>
          ))}
        </div>

        <div className="center">
          <Link className="pill pill-dark" href="/contact">
            Get your institution listed <i>↗</i>
          </Link>
        </div>

        <p className="unote" style={{ textAlign: "center" }}>
          Already listed and something is wrong? Tell us and we will correct it —{" "}
          <Link href="/contact" className="underline decoration-brand decoration-2 underline-offset-4">
            send us the details
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
