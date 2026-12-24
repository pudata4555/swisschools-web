import Link from "next/link";

const ALL = [
  { href: "/tools/eligibility", title: "Eligibility checker" },
  { href: "/tools/profile-evaluation", title: "Profile evaluation" },
  { href: "/tools/cost-calculator", title: "Cost calculator" },
  { href: "/tools/cgpa-converter", title: "CGPA converter" },
  { href: "/tools/english-score", title: "English score converter" },
  { href: "/tools/compare", title: "Compare universities" },
];

function Leaf() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19c0-7 5-12 14-13-1 9-6 13-14 13z" />
      <path d="M5 19c3-4 6-6 10-8" />
    </svg>
  );
}

/** The frame every tool page shares: heading, the tool, a counsellor prompt and the other tools. */
export default function ToolPage({
  href,
  title,
  intro,
  note,
  children,
}: {
  href: string;
  title: string;
  intro: string;
  note?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <section className="band" style={{ paddingBottom: "2.5rem" }}>
        <div className="wrap">
          <div className="intro" style={{ marginBottom: 0 }}>
            <p className="eyebrow"><Leaf /> <Link href="/tools">Tools</Link></p>
            <h1 className="serif" style={{ fontSize: "clamp(2.4rem,5.2vw,4.65rem)", lineHeight: 1.02, letterSpacing: "-.025em", color: "#092759" }}>
              {title}
            </h1>
            <p style={{ fontSize: 15, lineHeight: 1.65, maxWidth: "36rem", color: "#4A5A78" }}>{intro}</p>
          </div>
        </div>
      </section>

      <section style={{ background: "#F4F7FB", borderBlock: "1px solid #E8EEF6", padding: "3rem 0 4rem" }}>
        <div className="wrap">{children}</div>
      </section>

      {note && (
        <section style={{ padding: "2.5rem 0 0" }}>
          <div className="wrap">
            <div style={{ maxWidth: "46rem", fontSize: 13.5, lineHeight: 1.7, color: "#4A5A78" }}>{note}</div>
          </div>
        </section>
      )}

      <section className="band" style={{ paddingTop: "3.5rem" }}>
        <div className="wrap" style={{ display: "grid", gap: "2.5rem" }}>
          <div className="rounded-2xl p-8" style={{ background: "#092759", color: "#fff" }}>
            <h2 className="font-display text-3xl font-light italic" style={{ color: "#fff" }}>Want a counsellor to check this with you?</h2>
            <p className="mt-2 max-w-xl text-[14.5px]" style={{ color: "rgba(255,255,255,.82)" }}>
              Bring your marksheets and test scores to a free session. We&apos;ll tell you where you stand at each school
              and what would make your application stronger.
            </p>
            <Link className="pill" href="/contact" style={{ marginTop: "1.25rem", background: "#fff", color: "#092759" }}>
              Book free counselling <i style={{ background: "var(--red)", color: "#fff" }}>↗</i>
            </Link>
          </div>

          <nav aria-label="Other tools">
            <h2 className="font-display text-2xl font-light italic text-navy">Other tools</h2>
            <ul style={{ marginTop: "1rem", display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
              {ALL.filter((t) => t.href !== href).map((t) => (
                <li key={t.href}>
                  <Link className="pill pill-line" href={t.href}>{t.title} <i>→</i></Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>
    </>
  );
}
