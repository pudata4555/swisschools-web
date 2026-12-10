import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getUniversity, getAllCourses } from "@/lib/api";
import { clean, normalizeLevel, tuitionLabel } from "@/lib/format";
import type { Course } from "@/lib/types";

export const revalidate = 300;

const LEVEL_ORDER = ["Foundation", "Diploma", "Certificate", "Bachelor", "Masters", "MBA", "Doctorate", "Minor", "Programme"];

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const u = await getUniversity(params.id);
  if (!u) return { title: "University" };
  return {
    title: `${clean(u.universityName)} — programmes, admission and fees`,
    description: clean(u.description?.replace(/<[^>]+>/g, " ")).slice(0, 160),
  };
}

function mostCommon(values: string[]): string | null {
  const m = new Map<string, number>();
  for (const v of values) if (v) m.set(v, (m.get(v) || 0) + 1);
  let best: string | null = null, n = 0;
  m.forEach((count, v) => { if (count > n) { n = count; best = v; } });
  return best;
}

export default async function UniversityDetail({ params }: { params: { id: string } }) {
  const [u, allCourses] = await Promise.all([getUniversity(params.id), getAllCourses()]);
  if (!u) notFound();

  const name = clean(u.universityName);
  const programmes = allCourses.filter((c) => clean(c.universityName).toLowerCase() === name.toLowerCase());

  // Derived facts from real programme data
  const location = mostCommon(programmes.map((c) => clean(c.location)));
  const levels = Array.from(new Set(programmes.map((c) => normalizeLevel(c.levelOfStudy))))
    .sort((a, b) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b));
  const languages = Array.from(new Set(programmes.map((c) => clean(c.language)).filter(Boolean)));

  const grouped = new Map<string, Course[]>();
  for (const lvl of levels) grouped.set(lvl, programmes.filter((c) => normalizeLevel(c.levelOfStudy) === lvl));

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-navy text-white">
        {u.universityImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={u.universityImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/75 to-navy/30" />
        <div className="container-x relative pb-12 pt-28 lg:pb-16 lg:pt-40">
          <nav className="text-sm text-white/70">
            <Link href="/universities" className="hover:text-white">Universities</Link>
            <span className="mx-2">/</span>
            <span className="text-white/90">{name}</span>
          </nav>
          <h1 className="mt-5 max-w-4xl font-display text-4xl font-bold leading-[1.02] text-white sm:text-5xl lg:text-6xl">
            {name}
          </h1>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#programmes" className="btn-primary">See {programmes.length} programme{programmes.length === 1 ? "" : "s"}</a>
            <Link href="/contact" className="btn bg-white text-navy hover:bg-white/90">Book free counselling</Link>
          </div>
        </div>
      </section>

      {/* FACTS STRIP */}
      <section className="border-b border-line bg-white">
        <div className="container-x grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x">
          {[
            ["Location", location || "Switzerland"],
            ["Programmes", String(programmes.length)],
            ["Levels", levels.length ? levels.join(", ") : "—"],
            ["Taught in", languages.length ? languages.join(", ") : "English and local languages"],
          ].map(([k, v], i) => (
            <div key={k} className={`py-5 ${i > 0 ? "sm:pl-6" : ""} ${i < 3 ? "sm:pr-6" : ""}`}>
              <div className="text-[13px] text-ink-muted">{k}</div>
              <div className="mt-1 font-display text-[15px] font-semibold leading-snug text-navy">{v}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT + SIDE */}
      <section className="container-x grid gap-12 py-14 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-20">
        <div>
          <span className="rule" />
          <h2 className="mt-4 font-display text-3xl font-bold text-navy">About {name}</h2>
          {u.description ? (
            <div className="prose-rich measure mt-6 text-[16px] leading-relaxed text-ink" dangerouslySetInnerHTML={{ __html: u.description }} />
          ) : (
            <p className="measure mt-6 text-ink-muted">A full profile for this institution is being written. The programme list below is live.</p>
          )}
        </div>
        <aside className="h-fit lg:sticky lg:top-24">
          <div className="panel p-6">
            <h3 className="font-display text-lg font-bold text-navy">Thinking about {name}?</h3>
            <p className="mt-2 text-sm text-ink-muted">
              A counsellor can check your eligibility, explain the fees and intakes, and walk you through the application.
            </p>
            <Link href="/contact" className="btn-primary mt-5 w-full">Book free counselling</Link>
            <a href="https://wa.me/41783336264" className="btn-outline mt-2 w-full">Message on WhatsApp</a>
          </div>
        </aside>
      </section>

      {/* PROGRAMMES, GROUPED BY LEVEL */}
      <section id="programmes" className="border-t border-line bg-paper">
        <div className="container-x py-14 lg:py-20">
          <span className="rule" />
          <h2 className="mt-4 font-display text-3xl font-bold text-navy">Programmes at {name}</h2>
          {programmes.length === 0 ? (
            <p className="mt-6 text-ink-muted">Programme listings for this university are being updated.</p>
          ) : (
            <div className="mt-10 space-y-12">
              {levels.map((lvl) => {
                const items = grouped.get(lvl) || [];
                return (
                  <div key={lvl} className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
                    <div>
                      <h3 className="font-display text-xl font-bold text-navy">{lvl}</h3>
                      <p className="mt-1 text-sm text-ink-muted">{items.length} programme{items.length === 1 ? "" : "s"}</p>
                    </div>
                    <ul className="divide-y divide-line rounded-lg border border-line bg-white">
                      {items.map((c) => (
                        <li key={c._id}>
                          <Link href={`/courses/${c._id}`} className="group grid gap-1 px-5 py-4 transition-colors hover:bg-paper sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                            <div>
                              <div className="font-display text-[15px] font-semibold text-navy group-hover:text-brand">{clean(c.programName)}</div>
                              <div className="mt-0.5 flex flex-wrap gap-x-4 text-[13px] text-ink-muted">
                                {c.duration && <span>{clean(c.duration)}</span>}
                                {c.location && <span>{clean(c.location)}</span>}
                              </div>
                            </div>
                            <div className="text-[13px] font-medium text-navy sm:text-right">{tuitionLabel(c)}</div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
