import Link from "next/link";
import HeroVideo from "@/components/HeroVideo";
import { getUniversities, getCourses, getBlogs } from "@/lib/api";
import UniversityCard from "@/components/UniversityCard";
import CourseCard from "@/components/CourseCard";
import FaqAccordion, { Faq } from "@/components/FaqAccordion";
import { formatDate } from "@/lib/format";

export const revalidate = 300;

const FAQS: Faq[] = [
  { q: "Why should I choose Switzerland for higher education?", a: "Switzerland is known for its world-class education system, high academic standards, multicultural environment, and strong career opportunities in global industries like hospitality, business, engineering, finance and diplomacy." },
  { q: "What languages are the programmes taught in?", a: "Most Bachelor and Master programmes at private universities and business schools are offered in English. Some public universities teach in German, French or Italian depending on the region." },
  { q: "What is the cost of living for students?", a: "Roughly CHF 1,500–2,500 per month, covering accommodation, food, transport and insurance." },
  { q: "Are scholarships available for international students?", a: "Yes — many universities and the Swiss Government offer merit-based scholarships for international students." },
  { q: "What visa do I need to study in Switzerland?", a: "A Swiss Student Visa (Type D) is required for programmes longer than three months. You must show proof of roughly CHF 21,000–25,000 per year for living expenses and tuition." },
  { q: "Can I work while studying?", a: "Yes — international students can work up to 15 hours per week during term and full-time during holidays, with the required permission." },
];

const PILLARS = [
  { title: "Find the right programme", body: "Compare English-taught and local-language programmes across business, hospitality, engineering, finance and technology." },
  { title: "Know the real cost", body: "Tuition and living costs in CHF, with an INR view for families planning from India and South Asia." },
  { title: "Get the paperwork right", body: "Document checklists, application tracking, and help with scholarships and the Swiss student visa." },
];

const FACTS = [
  ["Safe and multicultural", "English, German, French and Italian are spoken across the country."],
  ["Globally ranked", "Home to ETH Zurich, EPFL and some of the world's leading hospitality schools."],
  ["Work while studying", "Up to 15 hours a week in term, and full-time during holidays."],
  ["Stay after graduating", "A job-search permit after graduation, for qualified graduates."],
];

const TOOLS = [
  ["Cost calculator", "Tuition and living costs in CHF and INR.", "/tools/cost-calculator"],
  ["Eligibility checker", "See where your marks and test scores fit.", "/tools/eligibility"],
  ["CGPA converter", "Indian percentage to ECTS and Swiss scales.", "/tools/cgpa-converter"],
  ["English score converter", "IELTS, TOEFL and PTE equivalents.", "/tools/english-score"],
  ["Profile evaluation", "A shortlist based on your profile.", "/tools/profile-evaluation"],
  ["Compare universities", "Weigh options side by side.", "/tools/compare"],
];

export default async function HomePage() {
  const [universities, { courses }, blogs] = await Promise.all([
    getUniversities(8),
    getCourses(8),
    getBlogs(3),
  ]);

  return (
    <>
      {/* HERO: full-screen banner video, one headline, search bar */}
      <section className="relative flex min-h-[88vh] items-end overflow-hidden bg-ink text-white">
        <HeroVideo />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/25" />
        <div className="container-x relative pb-16 pt-40 sm:pb-20">
          <span className="rule" />
          <h1 className="mt-6 max-w-3xl font-display text-4xl font-bold leading-[1.04] text-white sm:text-5xl lg:text-[4.25rem]">
            Study in Switzerland, planned properly from the start.
          </h1>
          <form action="/courses" method="get" role="search" className="mt-10 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <label htmlFor="hero-search" className="sr-only">Search programmes</label>
            <input
              id="hero-search"
              name="q"
              type="search"
              placeholder="Subject, university or city"
              className="h-14 flex-1 rounded-md border border-white/20 bg-white px-5 text-base text-ink placeholder:text-ink-soft focus:border-brand focus:outline-none"
            />
            <button type="submit" className="btn-primary h-14 px-8 text-base">Search programmes</button>
          </form>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/80">
            <Link href="/contact" className="font-semibold text-white underline decoration-brand decoration-2 underline-offset-8 hover:decoration-white">
              Book free counselling
            </Link>
            <Link href="/tools/cost-calculator" className="font-semibold text-white underline decoration-white/30 underline-offset-8 hover:decoration-white">
              Calculate costs in CHF and INR
            </Link>
          </div>
        </div>
      </section>

      {/* PILLARS */}
      <section className="container-x grid gap-10 py-20 md:grid-cols-3 lg:py-24">
        {PILLARS.map((p) => (
          <div key={p.title} className="border-t-2 border-navy pt-6">
            <h2 className="font-display text-xl font-bold text-navy">{p.title}</h2>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-ink-muted">{p.body}</p>
          </div>
        ))}
      </section>

      {/* WHY SWITZERLAND */}
      <section className="border-y border-line bg-paper">
        <div className="container-x grid gap-14 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:py-24">
          <div>
            <span className="rule" />
            <h2 className="mt-4 font-display text-3xl font-bold text-navy sm:text-4xl">
              Higher education in Switzerland, explained step by step.
            </h2>
            <p className="measure mt-5 text-[16px] leading-relaxed text-ink-muted">
              We help you find programmes that fit your marks, interests and career plans. From shortlisting
              universities to preparing applications and visa paperwork, each step is laid out clearly.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/about" className="btn-outline">About us</Link>
              <Link href="/guides" className="btn-ghost">Read the guides</Link>
            </div>
          </div>
          <dl className="facts self-start">
            {FACTS.map(([t, b]) => (
              <div key={t} className="block">
                <dt className="text-[15px] font-semibold text-navy">{t}</dt>
                <dd className="mt-1 text-left text-[15px] font-normal leading-relaxed text-ink-muted">{b}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* FEATURED UNIVERSITIES */}
      {universities.length > 0 && (
        <section className="container-x py-20 lg:py-24">
          <div className="flex items-end justify-between gap-6">
            <div>
              <span className="rule" />
              <h2 className="mt-4 font-display text-3xl font-bold text-navy sm:text-4xl">Swiss universities</h2>
            </div>
            <Link href="/universities" className="hidden text-sm font-semibold text-navy underline decoration-brand decoration-2 underline-offset-8 hover:text-brand sm:inline">
              All universities
            </Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {universities.slice(0, 8).map((u) => (
              <UniversityCard key={u._id} u={u} />
            ))}
          </div>
        </section>
      )}

      {/* POPULAR COURSES */}
      {courses.length > 0 && (
        <section className="bg-paper py-20 lg:py-24">
          <div className="container-x">
            <div className="flex items-end justify-between gap-6">
              <div>
                <span className="rule" />
                <h2 className="mt-4 font-display text-3xl font-bold text-navy sm:text-4xl">Programmes to look at</h2>
              </div>
              <Link href="/courses" className="hidden text-sm font-semibold text-navy underline decoration-brand decoration-2 underline-offset-8 hover:text-brand sm:inline">
                Browse all programmes
              </Link>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {courses.slice(0, 8).map((c) => (
                <CourseCard key={c._id} c={c} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TOOLS */}
      <section className="bg-navy text-white">
        <div className="container-x py-20 lg:py-24">
          <span className="rule" />
          <h2 className="mt-4 max-w-2xl font-display text-3xl font-bold text-white sm:text-4xl">Free student tools</h2>
          <ul className="mt-12 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.map(([t, b, href]) => (
              <li key={href} className="border-t border-white/15">
                <Link href={href} className="group block py-7 transition-colors">
                  <span className="font-display text-lg font-semibold text-white group-hover:text-brand-100">{t}</span>
                  <span className="mt-1.5 block text-sm text-white/70">{b}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* BLOG */}
      {blogs.length > 0 && (
        <section className="container-x py-20 lg:py-24">
          <div className="flex items-end justify-between gap-6">
            <div>
              <span className="rule" />
              <h2 className="mt-4 font-display text-3xl font-bold text-navy sm:text-4xl">From the guides</h2>
            </div>
            <Link href="/guides" className="hidden text-sm font-semibold text-navy underline decoration-brand decoration-2 underline-offset-8 hover:text-brand sm:inline">
              All guides
            </Link>
          </div>
          <ul className="mt-10 divide-y divide-line border-y border-line">
            {blogs.map((b) => (
              <li key={b._id}>
                <Link href={`/guides/${b.slug}`} className="group grid gap-2 py-6 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-baseline sm:gap-8">
                  <span className="text-sm text-ink-soft">{formatDate(b.createdAt)}</span>
                  <span>
                    <span className="block font-display text-lg font-semibold text-navy group-hover:text-brand">{b.title}</span>
                    {b.excerpt && <span className="mt-1 line-clamp-2 block text-sm text-ink-muted">{b.excerpt}</span>}
                  </span>
                  <span className="text-sm font-semibold text-brand">Read</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* FAQ */}
      <section className="border-t border-line bg-paper">
        <div className="container-x grid gap-12 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:py-24">
          <div>
            <span className="rule" />
            <h2 className="mt-4 font-display text-3xl font-bold text-navy sm:text-4xl">Common questions</h2>
            <p className="mt-5 text-[16px] leading-relaxed text-ink-muted">
              Still unsure about something?{" "}
              <Link href="/contact" className="font-semibold text-navy underline decoration-brand decoration-2 underline-offset-4 hover:text-brand">
                Talk to a counsellor
              </Link>.
            </p>
          </div>
          <FaqAccordion items={FAQS} />
        </div>
      </section>

      {/* CTA */}
      <section className="container-x py-20 lg:py-24">
        <div className="flex flex-col gap-8 border-l-4 border-brand pl-6 sm:flex-row sm:items-center sm:justify-between sm:pl-10">
          <div>
            <h2 className="font-display text-3xl font-bold text-navy sm:text-4xl">Plan your Swiss application with a counsellor.</h2>
            <p className="mt-3 max-w-xl text-[16px] text-ink-muted">
              A free session covers your shortlist, deadlines, scholarships and visa steps.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link href="/contact" className="btn-primary">Book free counselling</Link>
            <a href="https://wa.me/41783336264" className="btn-outline">WhatsApp us</a>
          </div>
        </div>
      </section>
    </>
  );
}
