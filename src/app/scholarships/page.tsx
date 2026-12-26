import type { Metadata } from "next";

export const revalidate = 300;
import Link from "next/link";
import { loadScholarships, SCHOLARSHIPS_CHECKED, type Scholarship } from "@/lib/scholarships";

export const metadata: Metadata = {
  title: "Scholarships in Switzerland",
  description:
    "Scholarships open to international students at Swiss universities: ETH, EPFL, Geneva, Lausanne, Lugano, St.Gallen, EHL and the Swiss Government Excellence Scholarships, with amounts and deadlines.",
};

function Leaf() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19c0-7 5-12 14-13-1 9-6 13-14 13z" />
      <path d="M5 19c3-4 6-6 10-8" />
    </svg>
  );
}

const GROUPS: { status: Scholarship["status"]; title: string; intro: string }[] = [
  { status: "open", title: "Open now", intro: "Still accepting applications for the coming intake." },
  {
    status: "next-round",
    title: "Next round",
    intro: "This year's deadline has passed. Plan for the next one: most close months before the course starts.",
  },
  {
    status: "rolling",
    title: "Apply with your admission or ask the provider",
    intro: "No fixed public deadline, or assessed alongside your programme application.",
  },
];

const STATUS_STYLE: Record<Scholarship["status"], { label: string; bg: string; fg: string }> = {
  open: { label: "Open now", bg: "#E6F3EA", fg: "#1C6B3A" },
  "next-round": { label: "Next round", bg: "#E8EEF6", fg: "#092759" },
  rolling: { label: "Ongoing", bg: "#F4F1EA", fg: "#6B4E16" },
};

function Card({ s }: { s: Scholarship }) {
  const st = STATUS_STYLE[s.status];
  return (
    <article className="panel" style={{ padding: "1.75rem", display: "flex", flexDirection: "column", gap: "0.9rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "flex-start" }}>
        <p className="text-[12.5px] font-semibold" style={{ color: "var(--red)" }}>{s.provider}</p>
        <span
          className="text-[11.5px] font-semibold"
          style={{ background: st.bg, color: st.fg, padding: "0.3rem 0.7rem", borderRadius: 100, whiteSpace: "nowrap" }}
        >
          {st.label}
        </span>
      </div>
      <h3 className="font-display text-2xl font-light italic text-navy" style={{ lineHeight: 1.15 }}>{s.name}</h3>
      <p className="text-[15px] font-semibold text-navy">{s.amount}</p>
      <dl className="text-[13.5px] leading-relaxed text-ink-muted" style={{ display: "grid", gap: "0.45rem" }}>
        <div><dt className="inline font-semibold text-navy">Level: </dt><dd className="inline">{s.levels.join(", ")}</dd></div>
        <div><dt className="inline font-semibold text-navy">Who: </dt><dd className="inline">{s.who}</dd></div>
        <div><dt className="inline font-semibold text-navy">How: </dt><dd className="inline">{s.how}</dd></div>
        <div><dt className="inline font-semibold text-navy">Deadline: </dt><dd className="inline">{s.opensOrCloses}</dd></div>
      </dl>
      {s.note && (
        <p className="text-[12.5px] leading-relaxed text-ink-muted" style={{ borderLeft: "2px solid var(--red)", paddingLeft: "0.75rem" }}>
          {s.note}
        </p>
      )}
      <div style={{ marginTop: "auto", paddingTop: "0.4rem" }}>
        <a className="pill pill-line" href={s.link} target="_blank" rel="noopener noreferrer">
          Official page <i>↗</i>
        </a>
      </div>
    </article>
  );
}

export default async function ScholarshipsPage() {
  const SCHOLARSHIPS = await loadScholarships();
  return (
    <>
      <section className="band" style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <div className="intro">
            <p className="eyebrow"><Leaf /> Funding</p>
            <h2 className="serif">Scholarships in Switzerland</h2>
            <p>
              {SCHOLARSHIPS.length} scholarships open to international students, from ETH and EPFL to Geneva,
              Lausanne, Lugano, St.Gallen and EHL. Most are for Master&apos;s study and are awarded on merit, so
              apply early and apply alongside your programme application.
            </p>
            <p className="text-[12.5px] text-ink-muted" style={{ marginTop: "0.75rem" }}>
              Checked against official sources on {SCHOLARSHIPS_CHECKED}. Amounts and dates change every year:
              always confirm on the provider&apos;s page before you apply.
            </p>
          </div>
        </div>
      </section>

      {GROUPS.map((g) => {
        const items = SCHOLARSHIPS.filter((s) => s.status === g.status);
        if (items.length === 0) return null;
        return (
          <section key={g.status} className="band" style={{ paddingTop: "2.5rem", paddingBottom: "1rem" }}>
            <div className="wrap">
              <h3 className="font-display text-3xl font-light italic text-navy">{g.title}</h3>
              <p className="mt-2 text-[14px] text-ink-muted">{g.intro}</p>
              <div
                style={{
                  marginTop: "1.5rem",
                  display: "grid",
                  gap: "1.25rem",
                  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 340px), 1fr))",
                }}
              >
                {items.map((s) => <Card key={s.slug} s={s} />)}
              </div>
            </div>
          </section>
        );
      })}

      <section className="band">
        <div className="wrap">
          <div className="rounded-2xl p-8" style={{ background: "var(--navy, #092759)", color: "#fff" }}>
            <h2 className="font-display text-3xl font-light italic" style={{ color: "#fff" }}>Not sure which you qualify for?</h2>
            <p className="mt-2 max-w-xl text-[14.5px]" style={{ color: "rgba(255,255,255,.82)" }}>
              Share your marks and your shortlist. A counsellor will tell you which of these fit, and check your
              application before you send it. Scholarship help is free.
            </p>
            <Link className="pill" href="/contact" style={{ marginTop: "1.25rem", background: "#fff", color: "var(--navy, #092759)" }}>
              Get scholarship help <i style={{ background: "var(--red)", color: "#fff" }}>↗</i>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
