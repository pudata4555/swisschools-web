import type { Metadata } from "next";
import Link from "next/link";
import FaqAccordion from "@/components/FaqAccordion";
import StepBar from "@/components/StepBar";
import { getUniversities } from "@/lib/api";
import { getSiteText, textReader } from "@/lib/site-text";
import { ARRIVAL, INSTITUTION_TYPES, LENDERS, STUDENT_FAQ, STUDENT_STEPS } from "@/lib/student-steps";
import { loadScholarships } from "@/lib/scholarships";
import { getContent, type ProviderRow } from "@/lib/api";

export const metadata: Metadata = {
  title: "Students: Study in Switzerland, Start to Finish",
  description:
    "Seven steps from your first shortlist to your first week in Switzerland: register, shortlist, English tests, applications, funding, the Type D visa and arrival.",
};

export const revalidate = 300;

function Pill({ href, label, primary }: { href: string; label: string; primary?: boolean }) {
  return primary ? (
    <Link className="pill" href={href} style={{ background: "#092759", color: "#fff" }}>
      {label} <i style={{ background: "var(--red)", color: "#fff" }}>↗</i>
    </Link>
  ) : (
    <Link className="pill pill-line" href={href}>
      {label} <i style={{ background: "#092759", color: "#fff" }}>↗</i>
    </Link>
  );
}

export default async function StudentsPage() {
  const [universities, siteText, SCHOLARSHIPS, providers] = await Promise.all([
    getUniversities(100), getSiteText(), loadScholarships(), getContent<ProviderRow>("providers"),
  ]);
  const banks = providers ? providers.filter((p) => p.category === "LOAN_BANK").map((p) => p.name) : LENDERS.banks;
  const nbfcs = providers ? providers.filter((p) => p.category === "LOAN_NBFC").map((p) => p.name) : LENDERS.nbfcs;
  const t = textReader(siteText);
  const institutions = universities.length > 0 ? universities.length : "Swiss";
  const steps = STUDENT_STEPS.map((s, i) => ({
    ...s,
    title: t(`students.s${i + 1}.title`) || s.title,
    body: t(`students.s${i + 1}.body`, { institutions }) || s.body,
  }));
  const open = SCHOLARSHIPS.filter((s) => s.status === "open").slice(0, 2);

  return (
    <>
      {/* HERO */}
      <section className="st-hero">
        <div className="wrap st-hero-in">
          <div>
            <p className="text-[13px] font-semibold" style={{ color: "var(--red)", margin: "0 0 20px" }}>{t("students.hero.eyebrow")}</p>
            <h1 className="serif">{t("students.hero.title")}</h1>
            <p className="text-[16px] leading-[1.7] text-ink-muted" style={{ marginTop: 24, maxWidth: "46ch" }}>{t("students.hero.intro")}</p>
            <form action="/courses" className="st-search" role="search">
              <label>
                What do you want to study?
                <input name="q" type="search" placeholder="Computer science, hospitality, finance…" />
              </label>
              <label style={{ flex: "0 1 150px" }}>
                Level
                <select name="level" defaultValue="Masters">
                  <option value="Masters">Master&apos;s</option>
                  <option value="Bachelor">Bachelor&apos;s</option>
                  <option value="MBA">MBA</option>
                  <option value="Doctorate">Doctoral</option>
                </select>
              </label>
              <button type="submit">Search programmes</button>
            </form>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="st-photo" src="/media/hero-poster.jpg" alt="Stone sign reading Universität Zürich Zentrum" />
        </div>
      </section>

      <StepBar steps={steps.map((s) => ({ id: s.id, label: s.label }))} />

      {/* THE SEVEN STEPS */}
      <div className="wrap">
        {steps.map((s, i) => (
          <section key={s.id} id={s.id} className={`st-step${i % 2 ? " flip" : ""}`} aria-labelledby={`${s.id}-h`}>
            <div>
              <p className="text-[13px]" style={{ margin: 0, color: "var(--red)" }}>
                ({String(i + 1).padStart(2, "0")}) {s.label} · {s.price}
              </p>
              <h2 id={`${s.id}-h`} className="serif">{s.title}</h2>
              <p className="text-[15.5px] leading-[1.7] text-ink-muted" style={{ marginTop: 18, maxWidth: "48ch" }}>{s.body}</p>

              {s.tags && (
                <ul className="flex flex-wrap gap-2" style={{ marginTop: 22, listStyle: "none", padding: 0 }}>
                  {s.tags.map((tag) => (
                    <li key={tag} className="text-[13px] font-semibold text-navy" style={{ padding: "7px 14px", borderRadius: 100, background: "#F4F7FB" }}>{tag}</li>
                  ))}
                  <li className="text-[13px] text-ink-muted" style={{ padding: "7px 14px", borderRadius: 100, border: "1px solid rgba(9,39,89,.18)" }}>GRE and GMAT guidance</li>
                </ul>
              )}

              {s.points.length > 0 && (
                <ol>
                  {s.points.map((p, n) => (
                    <li key={p}><b>{n + 1}</b><span>{p}</span></li>
                  ))}
                </ol>
              )}

              {s.id === "arrival" && (
                <div style={{ marginTop: 28, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
                  {ARRIVAL.map((a) => (
                    <div key={a.title} className="st-box" style={{ padding: 22, borderTop: "3px solid var(--red)" }}>
                      <h3>{a.title}</h3>
                      <p className="text-[13.5px] leading-[1.6] text-ink-muted" style={{ marginTop: 10 }}>{a.body}</p>
                      <Link href={a.href} className="text-[13.5px] font-semibold text-navy hover:text-brand" style={{ display: "inline-block", marginTop: 14 }}>{a.cta} ↗</Link>
                    </div>
                  ))}
                </div>
              )}

              {s.links.length > 0 && (
                <div className="flex flex-wrap gap-3" style={{ marginTop: 32 }}>
                  {s.links.map((l) => <Pill key={l.href + l.label} {...l} />)}
                </div>
              )}
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="st-photo" src={s.img} alt={s.alt} loading={i === 0 ? "eager" : "lazy"} />

            {s.id === "funding" && (
              <>
                <div style={{ gridColumn: "1 / -1", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 20 }}>
                  <div className="st-box">
                    <h3>Partner banks</h3>
                    <p className="text-[13px] leading-[1.6] text-ink-muted" style={{ marginTop: 8 }}>Usually the lowest rates, often with collateral or a co-applicant.</p>
                    <ul className="grid grid-cols-2 text-[13.5px] text-navy" style={{ margin: "18px 0 0", padding: 0, listStyle: "none", gap: "10px 16px" }}>
                      {banks.map((b) => <li key={b}>{b}</li>)}
                    </ul>
                  </div>
                  <div className="st-box">
                    <h3>NBFCs and specialist lenders</h3>
                    <p className="text-[13px] leading-[1.6] text-ink-muted" style={{ marginTop: 8 }}>Often lend without collateral and decide faster, usually at a higher rate.</p>
                    <ul className="grid grid-cols-2 text-[13.5px] text-navy" style={{ margin: "18px 0 0", padding: 0, listStyle: "none", gap: "10px 16px" }}>
                      {nbfcs.map((b) => <li key={b}>{b}</li>)}
                    </ul>
                  </div>
                  <div className="st-box" style={{ borderTop: "3px solid var(--red)" }}>
                    <h3>Scholarships open now</h3>
                    <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 14 }}>
                      {open.map((sc) => (
                        <div key={sc.slug}>
                          <b className="text-[13.5px] text-navy">{sc.provider}: {sc.name}</b>
                          <p className="text-[12.5px] leading-[1.55] text-ink-muted" style={{ marginTop: 4 }}>{sc.amount}. {sc.opensOrCloses}.</p>
                        </div>
                      ))}
                      <Link href="/scholarships" className="text-[13.5px] font-semibold text-navy hover:text-brand">All {SCHOLARSHIPS.length} scholarships ↗</Link>
                    </div>
                  </div>
                </div>
                <p className="text-[12px] text-ink-muted" style={{ gridColumn: "1 / -1", marginTop: -8 }}>
                  Rates, fees and limits vary and change often. The lender decides on approval, amount and final terms. We do not charge students for loan help.
                </p>
              </>
            )}
          </section>
        ))}
      </div>

      {/* WHERE YOU COULD STUDY */}
      <section style={{ padding: "clamp(4rem,10vh,6rem) 0", background: "#F4F7FB" }}>
        <div className="wrap">
          <h2 className="serif text-navy" style={{ fontSize: "clamp(2.2rem,4vw,3.25rem)", lineHeight: 1.05, maxWidth: "18ch" }}>Where you could study</h2>
          <p className="text-[15.5px] leading-[1.7] text-ink-muted" style={{ marginTop: 16, maxWidth: "56ch" }}>Four kinds of institution, each with its own entry bar and cost.</p>
          <div style={{ marginTop: 44, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 20 }}>
            {INSTITUTION_TYPES.map((k) => (
              <Link key={k.title} href="/universities" className="st-box group" style={{ minHeight: 180, display: "flex", flexDirection: "column", gap: 10 }}>
                <span className="serif text-navy group-hover:text-brand" style={{ fontSize: 26 }}>{k.title}</span>
                <span className="text-[13.5px] leading-[1.6] text-ink-muted">{k.body}</span>
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-3" style={{ marginTop: 32 }}>
            <Pill href="/tools/eligibility" label="Check where you stand" />
            <Pill href="/tools/compare" label="Compare universities" />
          </div>
        </div>
      </section>

      {/* DASHBOARD */}
      <section style={{ padding: "clamp(4rem,10vh,6rem) 0" }}>
        <div className="wrap" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))", gap: "clamp(2rem,5vw,4rem)", alignItems: "center" }}>
          <div>
            <h2 className="serif text-navy" style={{ fontSize: "clamp(2.2rem,4vw,3.25rem)", lineHeight: 1.05 }}>Everything in one place</h2>
            <p className="text-[15.5px] leading-[1.7] text-ink-muted" style={{ marginTop: 18, maxWidth: "46ch" }}>
              Your shortlist, documents, applications and messages with your counsellor live on one dashboard, from step one to arrival.
            </p>
            <div style={{ marginTop: 32 }}><Pill href="/dashboard" label="Open your dashboard" primary /></div>
          </div>
          <div role="img" aria-label="Example of the student dashboard listing three applications" style={{ padding: 28, background: "#F4F7FB", border: "1px solid rgba(9,39,89,.12)", borderRadius: 16 }}>
            <div className="flex items-baseline justify-between"><b className="text-[15px] text-navy">Your applications</b><span className="text-[11.5px] text-ink-muted">Example</span></div>
            <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                ["ETH Zurich", "MSc Computer Science", "Offer received", "#E6F3EA", "#1C6B3A"],
                ["University of Zurich", "MSc Data Science", "Under review", "#E8EEF6", "#092759"],
                ["ZHAW", "MSc Business Administration", "Documents requested", "#FDECEC", "#A3050D"],
              ].map(([u, p, st, bg, fg]) => (
                <div key={u} className="flex items-center justify-between gap-3" style={{ padding: "16px 18px", background: "#fff", borderRadius: 10 }}>
                  <span className="text-[14px] text-navy"><b>{u}</b><br /><span className="text-[12.5px] text-ink-muted">{p}</span></span>
                  <span className="text-[12px] font-semibold" style={{ padding: "5px 12px", borderRadius: 100, background: bg, color: fg, whiteSpace: "nowrap" }}>{st}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section style={{ padding: "1rem 0 clamp(4rem,10vh,6rem)" }}>
        <div className="wrap" style={{ maxWidth: 860 }}>
          <h2 className="serif text-navy" style={{ fontSize: "clamp(2rem,3.5vw,2.75rem)", lineHeight: 1.1, marginBottom: 24 }}>Questions students ask</h2>
          <FaqAccordion items={STUDENT_FAQ} />
        </div>
      </section>

      {/* REGISTER */}
      <section style={{ background: "#092759", padding: "clamp(4rem,10vh,5.5rem) 0" }}>
        <div className="wrap flex flex-wrap items-center justify-between gap-8">
          <div>
            <h2 className="serif" style={{ fontSize: "clamp(2.2rem,4.5vw,3.5rem)", lineHeight: 1.05, color: "#fff" }}>{t("students.final.title")}</h2>
            <p className="text-[15.5px]" style={{ marginTop: 14, color: "rgba(255,255,255,.8)" }}>{t("students.final.body")}</p>
          </div>
          <Link className="pill" href="/register" style={{ background: "#fff", color: "#092759" }}>
            {t("students.final.button")} <i style={{ background: "var(--red)", color: "#fff" }}>↗</i>
          </Link>
        </div>
      </section>
    </>
  );
}
