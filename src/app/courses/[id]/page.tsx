import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourse } from "@/lib/api";
import { getProgrammeDetails, type ProgrammeDetails, type Pair } from "@/lib/programme-details";
import { clean, normalizeLevel, tuitionLabel } from "@/lib/format";
import type { Course } from "@/lib/types";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const c = await getCourse(params.id);
  if (!c) return { title: "Programme" };
  const d = await getProgrammeDetails(clean(c.programName), clean(c.universityName));
  const summary = d?.about || c.about?.replace(/<[^>]+>/g, " ") || "";
  return {
    title: `${clean(c.programName)} — ${clean(c.universityName)}`,
    description:
      clean(summary).slice(0, 160) ||
      `${clean(c.programName)} at ${clean(c.universityName)} in Switzerland.`,
  };
}

/**
 * The legacy catalogue is inconsistent: a field that is an array on one record
 * is a plain string on another, and calling .join or .map on the string throws.
 * Everything coming from it goes through here first.
 */
function toList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v) => typeof v === "string" && v.trim() !== "");
  if (typeof value === "string" && value.trim() !== "") {
    return value.split(/\s*[;|·]\s*|\s*,\s*(?=[A-Z])/).map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function Items({ items }: { items: unknown }) {
  const list = toList(items);
  if (!list.length) return null;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {list.map((it, i) => (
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

function Lead({ text }: { text?: string }) {
  if (!clean(text)) return null;
  return <p className="measure mb-5 text-[16px] leading-relaxed text-ink-muted">{clean(text)}</p>;
}

function Groups({ groups }: { groups?: Record<string, unknown> }) {
  const entries = Object.entries(groups || {})
    .map(([k, v]) => [k, toList(v)] as const)
    .filter(([, v]) => v.length);
  if (!entries.length) return null;
  return (
    <div className="space-y-8">
      {entries.map(([heading, items]) => (
        <div key={heading}>
          <h3 className="font-display text-base font-medium text-navy">{clean(heading)}</h3>
          <Items items={items} />
        </div>
      ))}
    </div>
  );
}

function CostTable({ rows }: { rows: Pair[] }) {
  return (
    <dl className="facts">
      {rows.map((r, i) => (
        <div key={`${r.label}-${i}`}>
          <dt>{clean(r.label)}</dt>
          <dd>{clean(r.value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function ProgramDetail({ params }: { params: { id: string } }) {
  const c: Course | null = await getCourse(params.id);
  if (!c) notFound();

  const name = clean(c.programName);
  const uni = clean(c.universityName);
  const level = normalizeLevel(c.levelOfStudy);
  const d: ProgrammeDetails | null = await getProgrammeDetails(name, uni);

  const campuses = toList(c.campuses).join(" · ");
  const intakes = toList(c.intakes).join(", ");
  const legacySpecialisations = toList(c.specialisations);
  const legacyHighlights = toList(c.highlights);
  const legacyRoles = toList(c.careers?.roles);
  const legacyEmployers = toList(c.careers?.employers);
  const legacyOutcomes = toList(c.learningOutcomes);
  const legacyAcademic = toList(c.admissionRequirements?.academic);
  const legacyDocuments = toList(c.admissionRequirements?.documents);
  const eng = c.admissionRequirements?.english;
  const engEntries = eng
    ? Object.entries(eng).filter(([, v]) => v !== undefined && v !== null && String(v) !== "")
    : [];

  // The document wins where we have one; the legacy catalogue fills the gaps.
  const duration = clean(d?.duration) || clean(c.duration);
  const language = clean(d?.language) || clean(c.language);
  const deadline =
    clean(d?.applicationDeadline) ||
    clean(typeof c.deadlines === "string" ? c.deadlines : c.applicationDeadline);

  const facts: [string, string | undefined][] = [
    ["Degree awarded", clean(d?.degreeAwarded) || clean(c.degreeAwarded)],
    ["Department", clean(d?.department)],
    ["Field of study", clean(c.fieldOfStudy)],
    ["Duration", duration],
    ["Credits", clean(d?.credits)],
    ["Study mode", clean(d?.studyMode) || clean(c.studyMode)],
    ["Location", clean(d?.campus) || clean(c.location) || clean(campuses)],
    ["Intakes", clean(d?.intake) || clean(intakes)],
    ["Application deadline", deadline],
    ["Language", language],
    ["Internship", clean(d?.internship)],
    ["Industry focus", clean(c.industryFocus)],
    ["Target audience", clean(c.targetAudience)],
    ...Object.entries(d?.otherFacts || {}).map(
      ([k, v]) => [clean(k), clean(v)] as [string, string | undefined],
    ),
  ];
  const visibleFacts = facts.map(([k, v]) => [k, clean(v)] as const).filter(([, v]) => v);

  const specialisations = d?.specialisations;
  const hasSpecialisations =
    Boolean(specialisations?.items?.length || Object.keys(specialisations?.groups || {}).length) ||
    Boolean(legacySpecialisations.length);
  const structure = d?.structure;
  const hasStructure = Boolean(structure?.items?.length || Object.keys(structure?.groups || {}).length);
  const highlights = d?.highlights?.length ? d.highlights : legacyHighlights;
  const careerRoles = d?.careers?.roles?.length ? d.careers.roles : legacyRoles;
  const careerGroups = d?.careers?.groups || {};
  const hasCareers = Boolean(careerRoles.length || Object.keys(careerGroups).length || legacyEmployers.length);
  const outcomes = d?.outcomes?.items?.length ? d.outcomes.items : legacyOutcomes;

  const adm = d?.admission;
  const admAcademic = adm?.academic?.length ? adm.academic : legacyAcademic;
  const admGeneral = adm?.items || [];
  const admLanguage = adm?.language || [];
  const admDocuments = adm?.documents?.length ? adm.documents : legacyDocuments;
  const admOther = Object.entries(adm?.other || {}).filter(([, v]) => v?.length);
  const hasAdmission = Boolean(
    admAcademic.length || admGeneral.length || admLanguage.length || engEntries.length ||
    admDocuments.length || admOther.length,
  );

  // Public institutions charge international students their own rate; the
  // write-ups mostly quote the resident one, so lead with what applies.
  const intl = c.tuition?.basis === "international";
  const fees = [
    ...(intl ? [{ label: "International students", value: tuitionLabel(c) }] : []),
    ...(d?.tuition?.fees || []),
  ];
  const living = d?.tuition?.living || [];
  const livingTotal = clean(d?.tuition?.total);
  const costNote = clean(d?.tuition?.note);
  const hasCosts = Boolean(fees.length || living.length || livingTotal || costNote);
  const headlineFee = intl ? tuitionLabel(c) : clean(fees[0]?.value) || tuitionLabel(c);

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
            {duration && <span className="text-sm text-white/80">{duration}</span>}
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
            {clean(d?.degreeAwarded) ? <span className="text-white/60"> · {clean(d?.degreeAwarded)}</span> : null}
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
            ["Tuition", headlineFee],
            ["Duration", duration || "See details"],
            ["Taught in", language || "See details"],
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

          {d?.about ? (
            <Section title="About the programme">
              <div className="measure space-y-4 text-[16px] leading-relaxed text-ink">
                {d.about.split(/\n{2,}/).map((p, i) => (
                  <p key={i}>{clean(p)}</p>
                ))}
              </div>
            </Section>
          ) : c.about ? (
            <Section title="About the programme">
              <div className="prose-rich measure text-[16px] leading-relaxed text-ink" dangerouslySetInnerHTML={{ __html: c.about }} />
            </Section>
          ) : null}

          {hasSpecialisations && (
            <Section title="Specialisations">
              <Lead text={specialisations?.lead} />
              {specialisations?.items?.length ? <Items items={specialisations.items} /> : null}
              <Groups groups={specialisations?.groups} />
              {!specialisations && legacySpecialisations.length ? <Items items={legacySpecialisations} /> : null}
            </Section>
          )}

          {hasStructure && (
            <Section title="Programme structure">
              <Lead text={structure?.lead} />
              {structure?.items?.length ? <Items items={structure.items} /> : null}
              <Groups groups={structure?.groups} />
            </Section>
          )}

          {highlights.length > 0 && (
            <Section title="Programme highlights">
              <Items items={highlights} />
            </Section>
          )}

          {hasCareers && (
            <Section title="Career opportunities">
              <Lead text={d?.careers?.lead} />
              <div className="space-y-8">
                {careerRoles.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Roles</h3>
                    <Items items={careerRoles} />
                  </div>
                ) : null}
                <Groups groups={careerGroups} />
                {legacyEmployers.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Employers and industries</h3>
                    <Items items={legacyEmployers} />
                  </div>
                ) : null}
              </div>
            </Section>
          )}

          {outcomes.length > 0 && (
            <Section title="Learning outcomes">
              <Lead text={d?.outcomes?.lead} />
              <Items items={outcomes} />
            </Section>
          )}

          {hasAdmission && (
            <Section title="Admission requirements">
              <Lead text={adm?.lead} />
              <div className="space-y-10">
                {admAcademic.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Academic</h3>
                    <Items items={admAcademic} />
                  </div>
                ) : null}
                {admGeneral.length ? (
                  <div>
                    {admAcademic.length ? (
                      <h3 className="font-display text-base font-medium text-navy">Also required</h3>
                    ) : null}
                    <Items items={admGeneral} />
                  </div>
                ) : null}
                {admLanguage.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Language</h3>
                    <Items items={admLanguage} />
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
                {admDocuments.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Documents</h3>
                    <Items items={admDocuments} />
                  </div>
                ) : null}
                {admOther.map(([heading, items]) => (
                  <div key={heading}>
                    <h3 className="font-display text-base font-medium text-navy">{clean(heading)}</h3>
                    <Items items={items} />
                  </div>
                ))}
              </div>
            </Section>
          )}

          {hasCosts && (
            <Section title="Tuition and living costs">
              <div className="space-y-10">
                {fees.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Tuition</h3>
                    <div className="mt-3"><CostTable rows={fees} /></div>
                  </div>
                ) : null}
                {living.length ? (
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">Living costs in {clean(d?.campus) || "Switzerland"}</h3>
                    <div className="mt-3"><CostTable rows={living} /></div>
                  </div>
                ) : null}
                {livingTotal ? (
                  <p className="measure text-[15px] leading-relaxed text-ink-muted">{livingTotal}</p>
                ) : null}
                {costNote ? (
                  <p className="measure text-[15px] leading-relaxed text-ink-muted">{costNote}</p>
                ) : null}
              </div>
            </Section>
          )}

          {d?.why?.length ? (
            <Section title="Why choose this programme">
              <Items items={d.why} />
            </Section>
          ) : null}

          {clean(d?.ideal) ? (
            <Section title="Who it suits">
              <p className="measure text-[16px] leading-relaxed text-ink">{clean(d?.ideal)}</p>
            </Section>
          ) : null}
        </div>

        {/* SIDEBAR */}
        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="panel p-6">
            <p className="text-[13px] text-ink-muted">Tuition</p>
            <p className="mt-1 font-display text-2xl font-light italic text-navy">{headlineFee}</p>
            {deadline ? (
              <p className="mt-4 text-[13px] leading-relaxed text-ink-muted">
                <span className="text-ink">Apply by</span> {deadline}
              </p>
            ) : null}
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
