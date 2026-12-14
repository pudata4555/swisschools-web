import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Partners",
  description:
    "Work with SwisSchools as a recruitment partner: refer students to Swiss universities, universities of applied sciences and hospitality schools.",
};

const POINTS = [
  {
    t: "Refer students with confidence",
    b: "Your students get the same catalogue we use ourselves — Swiss universities, universities of applied sciences and hospitality schools, with entry requirements, intakes and fees set out on each programme page.",
  },
  {
    t: "One place to track applications",
    b: "Applications, documents and status live on a single dashboard rather than across a dozen email threads.",
  },
  {
    t: "Switzerland, properly covered",
    b: "We work on one country. That means the visa route, the cantonal differences and the proof-of-funds rules are familiar rather than researched from scratch each time.",
  },
];

export default function PartnersPage() {
  return (
    <>
      <section className="band">
        <div className="wrap">
          <div className="intro">
            <p className="eyebrow">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 19c0-7 5-12 14-13-1 9-6 13-14 13z" />
                <path d="M5 19c3-4 6-6 10-8" />
              </svg>{" "}
              Partners
            </p>
            <h2 className="serif">Send your students to Switzerland with support behind you</h2>
            <p>
              For counsellors and recruitment agencies placing students from India and South Asia.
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
              Talk to us about partnering <i>↗</i>
            </Link>
          </div>

          <p className="unote" style={{ textAlign: "center" }}>
            Partnership terms are agreed case by case. Tell us where you are based and the volume you
            handle, and we will come back to you.
          </p>
        </div>
      </section>
    </>
  );
}
