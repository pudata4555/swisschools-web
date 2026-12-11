import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getUniversity, getAllCourses } from "@/lib/api";
import { clean, normalizeLevel, tuitionLabel } from "@/lib/format";
import type { Course } from "@/lib/types";

export const revalidate = 300;

const LEVEL_ORDER = ["Foundation", "Diploma", "Certificate", "Bachelor", "Masters", "MBA", "Doctorate", "Minor", "Programme"];

const APPLY_STEPS = [
  {
    title: "Check your route",
    body: "Your degree, your marks and your English score decide which intake you can realistically target. Worth settling before you pay an application fee.",
  },
  {
    title: "Prepare documents",
    body: "Transcripts, certificates and a passport copy. Upload each one once to your dashboard and reuse it across every application.",
  },
  {
    title: "Apply and track",
    body: "Submit before the deadline, then follow each application's status in one place rather than across a dozen inboxes.",
  },
];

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

function leadSentence(html?: string): string {
  if (!html) return "";
  const text = clean(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
  if (!text) return "";
  const stop = text.indexOf(". ");
  const first = stop > 40 ? text.slice(0, stop + 1) : text;
  return first.length > 240 ? first.slice(0, 237).trimEnd() + "…" : first;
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
  const lead = leadSentence(u.description);

  const grouped = new Map<string, Course[]>();
  for (const lvl of levels) grouped.set(lvl, programmes.filter((c) => normalizeLevel(c.levelOfStudy) === lvl));

  const facts: [string, string][] = [
    ["Location", location || "Switzerland"],
    ["Programmes listed", String(programmes.length)],
    ["Levels", levels.length ? levels.join(", ") : "—"],
    ["Taught in", languages.length ? languages.join(", ") : "English and local languages"],
  ];

  return (
    <>
      {/* OPENING — editorial, on white. The name carries the page. */}
      <section className="bg-white">
        <div className="container-x pb-10 pt-12 lg:pb-14 lg:pt-16">
          <nav className="text-sm text-ink-muted">
            <Link href="/universities" className="hover:text-navy">Universities</Link>
            <span className="mx-2 text-ink-soft">/</span>
            <span className="text-navy">{name}</span>
          </nav>
          <h1 className="mt-6 max-w-5xl font-display text-4xl font-light italic leading-[0.98] tracking-tightest text-navy sm:text-6xl lg:text-7xl">
            {name}
          </h1>
          {lead && (
            <p className="mt-8 max-w-3xl text-xl leading-[1.5] text-ink-muted sm:text-2xl">{lead}</p>
          )}
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="#programmes" className="btn-primary">
              See {programmes.length} programme{programmes.length === 1 ? "" : "s"}
            </a>
            <Link href="/contact" className="btn-outline">Book free counselling</Link>
          </div>
        </div>
      </section>

      {/* CAMPUS BAND */}
      <div className="container-x">
        <div className="relative aspect-[16/7] w-full overflow-hidden rounded-lg bg-paper">
          {u.universityImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={u.universityImage} alt={`${name} campus`} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center font-display text-7xl font-light italic text-navy/15">
              {name.charAt(0)}
            </div>
          )}
        </div>
      </div>

      {/* ABOUT + AT A GLANCE */}
      <section className="container-x grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-20 lg:py-20">
        <div>
          <span className="rule" />
          <h2 className="mt-4 font-display text-3xl font-light italic text-navy">About {name}</h2>
          {u.description ? (
            <div
              className="prose-rich measure mt-6 text-[17px] leading-[1.75] text-ink"
              dangerouslySetInnerHTML={{ __html: u.description }}
            />
          ) : (
            <p className="measure mt-6 text-ink-muted">
              A full profile for this institution is being written. The programme list below is live.
            </p>
          )}
        </div>

        <aside className="h-fit lg:sticky lg:top-32">
          <h2 className="font-display text-sm font-light italic uppercase tracking-wide text-navy">At a glance</h2>
          <dl className="mt-4">
            {facts.map(([k, v]) => (
              <div key={k} className="border-t border-line py-4">
                <dt className="text-[13px] text-ink-muted">{k}</dt>
                <dd className="mt-1 text-[15px] font-medium leading-snug text-navy">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 border-t-2 border-navy pt-6">
            <h3 className="font-display text-lg font-light italic text-navy">Thinking about {name}?</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              A counsellor can check your eligibility, explain the fees and intakes, and walk you through
              the application.
            </p>
            <Link href="/contact" className="btn-primary mt-5 w-full">Book free counselling</Link>
            <a href="https://wa.me/41783336264" className="btn-outline mt-2 w-full">Message on WhatsApp</a>
          </div>
        </aside>
      </section>

      {/* HOW TO APPLY */}
      <section className="border-y border-line bg-paper">
        <div className="container-x py-16 lg:py-20">
          <span className="rule" />
          <h2 className="mt-4 max-w-3xl font-display text-3xl font-light italic leading-tight text-navy sm:text-4xl">
            How to apply, in plain words.
          </h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3 lg:gap-14">
            {APPLY_STEPS.map((s) => (
              <div key={s.title}>
                <h3 className="font-display text-xl font-light italic text-navy">{s.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROGRAMMES, GROUPED BY LEVEL */}
      <section id="programmes" className="bg-white">
        <div className="container-x py-16 lg:py-20">
          <span className="rule" />
          <h2 className="mt-4 font-display text-3xl font-light italic text-navy">Programmes at {name}</h2>
          {programmes.length === 0 ? (
            <p className="mt-6 text-ink-muted">Programme listings for this university are being updated.</p>
          ) : (
            <div className="mt-10 space-y-12">
              {levels.map((lvl) => {
                const items = grouped.get(lvl) || [];
                return (
                  <div key={lvl} className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
                    <div>
                      <h3 className="font-display text-xl font-light italic text-navy">{lvl}</h3>
                      <p className="mt-1 text-sm text-ink-muted">{items.length} programme{items.length === 1 ? "" : "s"}</p>
                    </div>
                    <ul className="divide-y divide-line rounded-lg border border-line bg-white">
                      {items.map((c) => (
                        <li key={c._id}>
                          <Link href={`/courses/${c._id}`} className="group grid gap-1 px-5 py-4 transition-colors hover:bg-paper sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                            <div>
                              <div className="font-display text-[15px] font-medium text-navy group-hover:text-brand">{clean(c.programName)}</div>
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
