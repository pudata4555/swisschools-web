import Link from "next/link";
import HeroVideo from "@/components/HeroVideo";
import JourneyStepper from "@/components/JourneyStepper";
import GuideRail, { RailItem } from "@/components/GuideRail";
import { getUniversities, getAllCourses, getBlogs } from "@/lib/api";
import { clean, normalizeLevel } from "@/lib/format";

export const revalidate = 300;

/** The leaf-and-stem mark the demo sets before each section label. */
function Leaf() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19c0-7 5-12 14-13-1 9-6 13-14 13z" />
      <path d="M5 19c3-4 6-6 10-8" />
    </svg>
  );
}

export default async function HomePage() {
  const [universities, allCourses, blogs] = await Promise.all([
    getUniversities(60),
    getAllCourses(),
    getBlogs(6),
  ]);

  // Every figure on this page is counted from the live catalogue, never typed in.
  const countAtLevel = (bucket: string) =>
    allCourses.filter((c) => normalizeLevel(c.levelOfStudy) === bucket).length;
  const masters = countAtLevel("Masters");
  const bachelors = countAtLevel("Bachelor");
  const doctoral = countAtLevel("Doctorate");

  const perUniversity = new Map<string, number>();
  for (const c of allCourses) {
    const name = clean(c.universityName);
    if (name) perUniversity.set(name, (perUniversity.get(name) || 0) + 1);
  }

  // Course rows and university records spell the same institution differently
  // — "ETH Zurich" on a course, "ETH Zurich (Swiss Federal Institute of
  // Technology)" on the record — so match on a squashed key, and on whatever
  // sits in brackets, rather than on the name as written. Without this the
  // record is missed and the tile falls back to a placeholder image.
  const keysFor = (name: string) => {
    const lower = name.toLowerCase();
    const squash = (s: string) => s.replace(/[^a-z0-9]/g, "");
    const out = new Set<string>();
    out.add(squash(lower));
    out.add(squash(lower.replace(/\([^)]*\)/g, " ")));
    const bracketed = lower.match(/\(([^)]+)\)/);
    if (bracketed) out.add(squash(bracketed[1]));
    out.delete("");
    return Array.from(out);
  };

  const uniByKey = new Map<string, (typeof universities)[number]>();
  for (const u of universities) {
    for (const k of keysFor(clean(u.universityName))) if (!uniByKey.has(k)) uniByKey.set(k, u);
  }
  const findUni = (name: string) => keysFor(name).map((k) => uniByKey.get(k)).find(Boolean);

  // Counted from the university records: course rows carry spelling variants,
  // so counting those would read 51 where the catalogue holds 31.
  const institutionCount = universities.length;

  const featured = [...perUniversity.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => ({ name, count, u: findUni(name) }));

  // A real campus photograph for the statement band. Prefer the institutions
  // with the largest catalogues — their photographs are the strongest — and
  // fall back to any university that has one.
  const rankedPhotos = [...perUniversity.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => findUni(name)?.universityImage)
    .filter((x): x is string => Boolean(x));
  const anyPhotos = universities.map((u) => u.universityImage).filter((x): x is string => Boolean(x));
  const photos = rankedPhotos.length > 0 ? rankedPhotos : anyPhotos;
  const statementPhoto = photos[0];
  const journeyPhotos = photos.slice(0, 5);

  const rail: RailItem[] = blogs.map((b) => ({
    slug: b.slug,
    title: b.title,
    tag: "Guide",
    image: b.image,
  }));

  return (
    <>
      {/* HERO — the clip stays put while the card rises over it */}
      <div className="hero-shell">
      <section className="hero">
        <div className="ph ph-bg" aria-hidden="true"><span>Banner video</span></div>
        <HeroVideo className="hero-video" />
      </section>

      <div className="hero-card-wrap">
        <div className="wrap">
          <div className="hero-card">
          <h1 className="serif">Swiss education, planned with care.</h1>
          <div className="hero-row">
            <div className="creds">
              <div className="cred">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3l9 4-9 4-9-4 9-4z" />
                  <path d="M6.5 11.5V16c0 1.9 2.7 3.2 5.5 3.2S17.5 17.9 17.5 16v-4.5" />
                </svg>
                <div>
                  <b>{institutionCount} Swiss Institutions</b>
                  <span>ETH Zurich, EPFL, cantonal universities, applied sciences and hospitality schools</span>
                </div>
              </div>
              <div className="cred">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 5h14v14H5z" />
                  <path d="M8.5 9.5h7M8.5 13h7M8.5 16h4" />
                </svg>
                <div>
                  <b>{allCourses.length} Programmes</b>
                  <span>{masters} Master&rsquo;s, {bachelors} Bachelor&rsquo;s and {doctoral} doctoral routes</span>
                </div>
              </div>
              <div className="cred">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M3.5 12h17M12 3.5c2.8 3.3 2.8 13.2 0 17-2.8-3.8-2.8-13.7 0-17z" />
                </svg>
                <div>
                  <b>Guidance from South Asia</b>
                  <span>Costs in CHF and INR, and the student visa explained</span>
                </div>
              </div>
            </div>
            <div className="hero-note">
              <p>
                SwisSchools helps students from India and South Asia find the programme that fits their
                marks and budget — then guides them through the application, funding and visa, with a
                counsellor they can reach.
              </p>
              <Link className="pill pill-dark" href="/courses">Find Your Programme <i>↗</i></Link>
            </div>
          </div>
          </div>
        </div>
      </div>
      </div>

      {/* WHY SWITZERLAND */}
      <section className="quote" id="why">
        <div className="wrap">
          <div className="inner">
            <p className="eyebrow"><Leaf /> Why Switzerland</p>
            <p className="big">
              No two applicants are the same. The right shortlist depends on your marks, your budget and
              where you want to end up.
            </p>
          </div>
          <figure>
            {statementPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={statementPhoto} alt="" />
            ) : (
              <div className="ph" aria-hidden="true"><span>Image</span></div>
            )}
          </figure>
        </div>
      </section>

      {/* WHERE STUDENTS APPLY */}
      <section className="band" id="fields">
        <div className="wrap">
          <div className="intro">
            <p className="eyebrow"><Leaf /> Where Students Apply</p>
            <h2 className="serif">The institutions with the widest choice of programmes</h2>
            <p>Programme counts are taken live from the SwisSchools catalogue.</p>
          </div>
          <div className="tiles">
            {featured.map(({ name, count, u }) => {
              const body = (
                <>
                  {u?.universityImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="cover" src={u.universityImage} alt="" />
                  ) : (
                    <div className="ph" aria-hidden="true"><span>{name}</span></div>
                  )}
                  <div className="tile-txt">
                    <h3>{name}</h3>
                    <p><b>{count} programmes</b> — listed on the platform today.</p>
                  </div>
                </>
              );
              return u ? (
                <Link className="tile" key={name} href={`/universities/${u._id}`}>{body}</Link>
              ) : (
                <article className="tile" key={name}>{body}</article>
              );
            })}
          </div>
          <div className="center">
            <Link className="pill pill-line" href="/universities">
              See All {institutionCount} Universities <i>↗</i>
            </Link>
          </div>
        </div>
      </section>

      {/* APPLICATION JOURNEY */}
      <JourneyStepper photos={journeyPhotos} />

      {/* THE ESSENTIALS */}
      <section className="glass-wrap" id="essentials">
        <div className="bg" aria-hidden="true">
          <div className="ph ph-dark ph-bg"><span>Image — Swiss landscape backdrop</span></div>
        </div>
        <div className="wrap">
          <div className="glass">
            <div>
              <p className="eyebrow"><Leaf /> The Essentials</p>
              <h3>{masters} Master&rsquo;s Programmes</h3>
            </div>
            <div className="glass-side">
              <div className="ph" aria-hidden="true"><span>Image</span></div>
              <Link href="/courses?level=Masters">Browse Master&rsquo;s Programmes</Link>
              <p>The largest group in the catalogue. Most are one to two years, and a good share are taught in English.</p>
              <div className="brackets"><span>( 1&ndash;2 years )</span><span>( 90&ndash;120 ECTS )</span></div>
            </div>
          </div>

          <div className="glass">
            <div>
              <p className="eyebrow"><Leaf /> The Essentials</p>
              <h3>{bachelors} Bachelor&rsquo;s Degrees</h3>
            </div>
            <div className="glass-side">
              <div className="ph" aria-hidden="true"><span>Image</span></div>
              <Link href="/courses?level=Bachelor">Browse Bachelor&rsquo;s Degrees</Link>
              <p>Typically three years and 180 ECTS. Public universities usually teach these in German, French or Italian.</p>
              <div className="brackets"><span>( 3 years )</span><span>( 180 ECTS )</span></div>
            </div>
          </div>

          <div className="glass">
            <div>
              <p className="eyebrow"><Leaf /> The Essentials</p>
              <h3>{doctoral} Doctoral Routes</h3>
            </div>
            <div className="glass-side">
              <div className="ph" aria-hidden="true"><span>Image</span></div>
              <Link href="/courses?level=Doctorate">Browse Doctoral Routes</Link>
              <p>Research degrees across the federal institutes and cantonal universities, usually funded as a salaried position.</p>
              <div className="brackets"><span>( Doctorate )</span><span>( PhD )</span></div>
            </div>
          </div>

          <div className="glass">
            <div>
              <p className="eyebrow"><Leaf /> The Essentials</p>
              <h3>{institutionCount} Institutions</h3>
            </div>
            <div className="glass-side">
              <div className="ph" aria-hidden="true"><span>Image</span></div>
              <Link href="/universities">See the Full List</Link>
              <p>Federal institutes, cantonal universities, universities of applied sciences and the hospitality schools.</p>
              <div className="brackets"><span>( Public )</span><span>( Applied sciences )</span><span>( Hospitality )</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* GUIDES */}
      {rail.length > 0 && (
        <section className="guides" id="guides">
          <div className="wrap">
            <div className="grow">
              <div>
                <h2>Insights from <em>SwisSchools</em></h2>
                <p className="sub">
                  {rail.length === 1 ? "One guide" : `${rail.length} guides`} published so far, written for
                  students applying from India and South Asia.
                </p>
              </div>
              <GuideRail items={rail} />
            </div>
          </div>
        </section>
      )}

      {/* READY TO BEGIN */}
      <section className="cta-band" id="cta">
        <div className="ph ph-dark ph-bg" aria-hidden="true"><span>Image — Swiss scenery</span></div>
        <div className="wrap">
          <h2 className="serif">Ready to Begin?</h2>
          <p>
            Counselling sessions are free and limited each week, so every student gets proper time. Tell us
            your marks and what you want to study, and we will come back with a shortlist.
          </p>
          <Link className="pill pill-glass" href="/contact">Request Your Free Consultation <i>↗</i></Link>
        </div>
      </section>

      {/* STANDING NOTE */}
      <section className="note">
        <div className="wrap">
          <div>
            <h4>A note on this page</h4>
            <p>
              SwisSchools provides guidance on studying in Switzerland. Admission decisions, tuition and visa
              outcomes rest with the universities and the Swiss authorities, and requirements change between
              intakes. Always confirm details with the institution before you apply.
            </p>
          </div>
          <div>
            <h4>Talk to a counsellor</h4>
            <p>
              A free session covers your shortlist, the entry requirements for your marks, deadlines and the
              visa steps.
            </p>
            <div style={{ marginTop: "1rem", display: "flex", flexWrap: "wrap", gap: ".6rem" }}>
              <Link className="pill pill-dark" href="/contact">Book Free Counselling <i>↗</i></Link>
              <a className="pill pill-line" href="https://wa.me/41783336264">WhatsApp <i>↗</i></a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
