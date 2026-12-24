/** The opening of a content page in the current style: a leaf label, a large serif heading and a short intro. */
export function Leaf() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19c0-7 5-12 14-13-1 9-6 13-14 13z" />
      <path d="M5 19c3-4 6-6 10-8" />
    </svg>
  );
}

export default function PageIntro({
  label,
  title,
  children,
  aside,
}: {
  label: string;
  title: string;
  children?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="band" style={{ paddingBottom: "2.75rem" }}>
      <div className="wrap" style={{ display: "grid", gap: "2.5rem", gridTemplateColumns: aside ? "repeat(auto-fit, minmax(min(100%, 420px), 1fr))" : undefined, alignItems: "end" }}>
        <div className="intro" style={{ marginBottom: 0 }}>
          <p className="eyebrow"><Leaf /> {label}</p>
          <h1 className="serif" style={{ fontSize: "clamp(2.4rem,5.2vw,4.65rem)", lineHeight: 1.02, letterSpacing: "-.025em", color: "#092759" }}>{title}</h1>
          {children && <div style={{ fontSize: 15, lineHeight: 1.65, maxWidth: "38rem", color: "#4A5A78", display: "grid", gap: "0.75rem" }}>{children}</div>}
        </div>
        {aside}
      </div>
    </section>
  );
}

/** A full-width stone band for the body of a page. */
export function Stone({ children, pad = "3rem 0 4rem" }: { children: React.ReactNode; pad?: string }) {
  return (
    <section style={{ background: "#F4F7FB", borderBlock: "1px solid #E8EEF6", padding: pad }}>
      <div className="wrap">{children}</div>
    </section>
  );
}

/** The navy closing panel used across pages. */
export function NavyCta({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <section style={{ padding: "3.5rem 0 4.5rem" }}>
      <div className="wrap">
        <div className="rounded-2xl p-8 sm:p-12" style={{ background: "#092759", color: "#fff" }}>
          <h2 className="font-display text-3xl font-light italic sm:text-4xl" style={{ color: "#fff", maxWidth: "24ch" }}>{title}</h2>
          <p className="mt-3 max-w-xl text-[15px]" style={{ color: "rgba(255,255,255,.82)" }}>{body}</p>
          <a className="pill" href={href} style={{ marginTop: "1.5rem", background: "#fff", color: "#092759" }}>
            {cta} <i style={{ background: "var(--red)", color: "#fff" }}>↗</i>
          </a>
        </div>
      </div>
    </section>
  );
}
