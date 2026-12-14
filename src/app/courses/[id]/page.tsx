import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourse } from "@/lib/api";
import { clean, normalizeLevel, tuitionLabel } from "@/lib/format";
import type { Course } from "@/lib/types";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const c = await getCourse(params.id);
  if (!c) return { title: "Programme" };
  return {
    title: `${clean(c.programName)} — ${clean(c.universityName)}`,
    description: clean(c.about?.replace(/<[^>]+>/g, " ")).slice(0, 160) ||
      `${clean(c.programName)} at ${clean(c.universityName)} in Switzerland.`,
  };
}

function Items({ items }: { items: string[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((it, i) => (
        <li key={i} className="py-3 text-[15px] leading-relaxed text-ink">
          {clean(it)}
        </li>
      ))}
    </ul>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line pt-12">
      <span className="rule" />
      <h2 className="mt-4 font-display text-2xl font-light italic text-navy sm:text-3xl">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default async function ProgramDetail({ params }: { params: { id: string } }) {
  const c: Course | null = await getCourse(params.id);
  if (!c) notFound();

  const name = clean(c.programName);
  const uni = clean(c.universityName);
  const level = normalizeLevel(c.levelOfStudy);
  const campuses = c.campuses?.join(" · ");
  const intakes = c.intakes?.join(", ");
  const eng = c.admissionRequirements?.english;
  const engEntries = eng ? Object.entries(eng).filter(([, v]) => v !== undefined && v !== null && String(v) !== "") : [];

  const facts: [string, string | undefined][] = [
    ["Degree awarded", c.degreeAwarded],
    ["Field of study", c.fieldOfStudy],
    ["Duration", c.duration],
    ["Study mode", c.studyMode],
    ["Location", c.location || campuses],
    ["Intakes", intakes || c.applicationDeadline],
    ["Application deadline", typeof c.deadlines === "string" ? c.deadlines : c.applicationDeadline],
    ["Language", c.language],
    ["Industry focus", c.industryFocus],
    ["Target audience", c.targetAudience],
  ];
  const visibleFacts = facts.map(([k, v]) => [k, clean(v)] as const).filter(([, v]) => v);

  const hasCareers = Boolean(c.careers?.roles?.length || c.careers?.employers?.length);
  const hasAdmission = Boolean(c.admissionRequirements?.academic?.length || engEntries.length || c.admissionRequirements?.documents?.length);

  return (
    <>
      {/* HERO */}
      <section className="bg-navy text-white">
        <div className="container-x pb-14 pt-28 lg:pb-20 lg:pt-36">
          <nav className="text-sm text-white/70">
            <Link href="/courses" className="hover:text-white">Courses</Link>
            <span className="mx-2">/</span>
            <span className="text-white/90">{name}</span>
          </nav>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="tag-red">{level}</span>
            {c.duration && <span className="text-sm text-white/80">{clean(c.duration)}</span>}
          </div>
          <h1 className="mt-4 max-w-4xl font-display text-4xl font-light italic leading-[1.04] text-white sm:text-5xl lg:text-6xl">
            {name}
          </h1>
          <p className="mt-5 text-lg text-white/85">
            {c.universityId ? (
              <Link href={`/universities/${c.universityId}`} className="underline decoration-white/40 underline-offset-4 hover:decoration-white">
                {uni}
              </Link>
            ) : (
              uni
            )}
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/contact" className="btn-primary">Apply with a counsellor</Link>
            <Link href="/contact" className="btn bg-white text-navy hover:bg-white/90">Book free counselling</Link>
          </div>
        </div>
      </section>

      {/* FACTS STRIP */}
      <section className="border-b border-line bg-white">
        <div className="container-x grid grid-cols-2 sm:grid-cols-4 sm:divide-x sm:divide-line">
          {[
            ["Level", level],
            ["Tuition", tuitionLabel(c)],
            ["Duration", clean(c.duration) || "See details"],
            ["Taught in", clean(c.language) || "See details"],
          ].map(([k, v], i) => (
            <div key={k} className={`py-5 ${i > 0 ? "sm:pl-6" : ""} ${i < 3 ? "sm:pr-6" : ""}`}>
              <div className="text-[13px] text-ink-muted">{k}</div>
              <div className="mt-1 font-display text-[15px] font-medium leading-snug text-navy">{v}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="container-x grid gap-12 py-14 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-20">
        {/* MAIN */}
        <div className="space-y-14">
          {visibleFacts.length > 0 && (
            <section>
              <span className="rule" />
              <h2 className="mt-4 font-display text-2xl font-light italic text-navy sm:text-3xl">Programme details</h2>
              <dl className="facts mt-6">
                {visibleFacts.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {c.about && (
            <Section title={`About the ${level.toLowerCase()}`}>
              <div className="prose-rich measure text-[16px] leading-relaxed text-ink" dangerouslySetInnerHTML={{ __html: c.about }} />
            </Section>
          )}

          {c.specialisations?.length ? (
            <Section title="Specialisations">
              <Items items={c.specialisations} />
            </Section>
          ) : null}

          {c.highlights?.length ? (
            <Section title="Programme highlights">
              <Items items={c.highlights} />
            </Section>
          ) : null}

          {hasCareers && (
            <Section title="Career opportunities">
              <div className="grid gap-10 sm:grid-cols-2">
                {c.careers?.roles?.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Roles</h3>
                    <Items items={c.careers.roles} />
                  </div>
                ) : null}
                {c.careers?.employers?.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Employers and industries</h3>
                    <Items items={c.careers.employers} />
                  </div>
                ) : null}
              </div>
            </Section>
          )}

          {c.learningOutcomes?.length ? (
            <Section title="Learning outcomes">
              <Items items={c.learningOutcomes} />
            </Section>
          ) : null}

          {hasAdmission && (
            <Section title="Admission requirements">
              <div className="space-y-10">
                {c.admissionRequirements?.academic?.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Academic</h3>
                    <Items items={c.admissionRequirements.academic} />
                  </div>
                ) : null}
                {engEntries.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">English proficiency</h3>
                    <dl className="facts mt-3">
                      {engEntries.map(([k, v]) => (
                        <div key={k}>
                          <dt>{k.toUpperCase()}</dt>
                          <dd>{String(v)}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : null}
                {c.admissionRequirements?.documents?.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Documents</h3>
                    <Items items={c.admissionRequirements.documents} />
                  </div>
                ) : null}
              </div>
            </Section>
          )}
        </div>

        {/* SIDEBAR */}
        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="panel p-6">
            <p className="text-[13px] text-ink-muted">Tuition</p>
            <p className="mt-1 font-display text-2xl font-light italic text-navy">{tuitionLabel(c)}</p>
            <Link href="/contact" className="btn-primary mt-6 w-full">Apply with a counsellor</Link>
            <Link href="/contact" className="btn-outline mt-2 w-full">Request fee breakdown</Link>
          </div>
          <div className="panel p-6">
            <h3 className="font-display text-lg font-light italic text-navy">Not sure this is the right fit?</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              A counsellor can check your marks and test scores, explain intakes and scholarships, and walk you through the Swiss student visa.
            </p>
            <a href="https://wa.me/41783336264" className="btn-ghost mt-4 w-full border border-line">Message on WhatsApp</a>
          </div>
        </aside>
      </div>
    </>
  );
}
