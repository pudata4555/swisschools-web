import Link from "next/link";
import HeroVideo from "@/components/HeroVideo";
import JourneyStepper from "@/components/JourneyStepper";
import GuideRail, { RailItem } from "@/components/GuideRail";
import { getUniversities, getAllCourses, getBlogs } from "@/lib/api";
import { clean, normalizeLevel } from "@/lib/format";
import { getSiteText, textReader } from "@/lib/site-text";

export const revalidate = 300;

/** Cover art for the guides, keyed by slug. The guides themselves live in the
 *  legacy API, which has no field for artwork, so the pairing is kept here.
 *  A guide with no entry falls back to the marked placeholder. */
const GUIDE_ART: Record<string, string> = {
  "public-vs-private-universities-in-switzerland": "/media/guides/public-vs-private.jpg",
  "top-10-universities-in-switzerland-for-international-students":
    "/media/guides/top-10-universities.jpg",
};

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
  const [universities, allCourses, blogs, siteText] = await Promise.all([
    getUniversities(60),
    getAllCourses(),
    getBlogs(6),
    getSiteText(),
  ]);
  const t = textReader(siteText);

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

  // Campus photographs for the journey stages. Prefer the institutions with
  // the largest catalogues — their photographs are the strongest — and fall
  // back to any university that has one.
  const rankedPhotos = [...perUniversity.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => findUni(name)?.universityImage)
    .filter((x): x is string => Boolean(x));
  const anyPhotos = universities.map((u) => u.universityImage).filter((x): x is string => Boolean(x));
  const photos = rankedPhotos.length > 0 ? rankedPhotos : anyPhotos;
  const journeyPhotos = photos.slice(0, 5);

  const rail: RailItem[] = blogs.map((b) => ({
    slug: b.slug,
    title: b.title,
    tag: "Guide",
    // Guides come from the legacy API, which carries no artwork, so the cover
    // is matched here by slug. A guide with no entry keeps the placeholder.
    image: b.image || GUIDE_ART[b.slug],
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
          <h1 className="serif">{t("home.hero.title")}</h1>
          <div className="hero-row">
            <div className="creds">
              <div className="cred">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3l9 4-9 4-9-4 9-4z" />
                  <path d="M6.5 11.5V16c0 1.9 2.7 3.2 5.5 3.2S17.5 17.9 17.5 16v-4.5" />
                </svg>
                <div>
                  <b>{institutionCount} {t("home.hero.cred1.label")}</b>
                  <span>{t("home.hero.cred1.body")}</span>
                </div>
              </div>
              <div className="cred">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 5h14v14H5z" />
                  <path d="M8.5 9.5h7M8.5 13h7M8.5 16h4" />
                </svg>
                <div>
                  <b>{allCourses.length} {t("home.hero.cred2.label")}</b>
                  <span>{t("home.hero.cred2.body", { masters, bachelors, doctoral })}</span>
                </div>
              </div>
              <div className="cred">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M3.5 12h17M12 3.5c2.8 3.3 2.8 13.2 0 17-2.8-3.8-2.8-13.7 0-17z" />
                </svg>
                <div>
                  <b>{t("home.hero.cred3.label")}</b>
                  <span>{t("home.hero.cred3.body")}</span>
                </div>
              </div>
            </div>
            <div className="hero-note">
              <p>{t("home.hero.note")}</p>
              <Link className="pill pill-dark" href="/courses">{t("home.hero.cta")} <i>↗</i></Link>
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
            <p className="eyebrow"><Leaf /> {t("home.why.eyebrow")}</p>
            <p className="big">{t("home.why.statement")}</p>
          </div>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/media/why-switzerland.webp"
              width={605}
              height={756}
              loading="lazy"
              alt="A student going through her university shortlist, marking up the programmes that fit her marks and budget."
            />
          </figure>
        </div>
      </section>

      {/* WHERE STUDENTS APPLY */}
      <section className="band" id="fields">
        <div className="wrap">
          <div className="intro">
            <p className="eyebrow"><Leaf /> {t("home.fields.eyebrow")}</p>
            <h2 className="serif">{t("home.fields.title")}</h2>
            <p>{t("home.fields.note")}</p>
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
                    <p>{t("home.fields.tile", { count })}</p>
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
              {t("home.fields.cta", { count: institutionCount })} <i>↗</i>
            </Link>
          </div>
        </div>
      </section>

      {/* APPLICATION JOURNEY */}
      <JourneyStepper
        photos={journeyPhotos}
        text={{
          eyebrow: t("home.journey.eyebrow"),
          title: t("home.journey.title"),
          body: t("home.journey.body"),
          cta: t("home.journey.cta"),
          steps: [1, 2, 3, 4, 5].map((n) => ({
            title: t(`home.journey.step${n}.title`),
            body: t(`home.journey.step${n}.body`),
          })),
        }}
      />

      {/* THE ESSENTIALS */}
      <section className="glass-wrap" id="essentials">
        <div className="bg" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/essentials/backdrop.jpg" alt="" width={1920} height={1080} loading="lazy" />
          <div className="scrim" />
        </div>
        <div className="wrap">
          <div className="glass">
            <div>
              <p className="eyebrow"><Leaf /> {t("home.essentials.eyebrow")}</p>
              <h3>{masters} Master&rsquo;s Programmes</h3>
            </div>
            <div className="glass-side">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/essentials/masters.jpg" alt="" width={800} height={450} loading="lazy" />
              <Link href="/courses?level=Masters">{t("home.essentials.masters.link")}</Link>
              <p>{t("home.essentials.masters.body")}</p>
              <div className="brackets"><span>( 1&ndash;2 years )</span><span>( 90&ndash;120 ECTS )</span></div>
            </div>
          </div>

          <div className="glass">
            <div>
              <p className="eyebrow"><Leaf /> {t("home.essentials.eyebrow")}</p>
              <h3>{bachelors} Bachelor&rsquo;s Degrees</h3>
            </div>
            <div className="glass-side">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/essentials/bachelors.jpg" alt="" width={800} height={450} loading="lazy" />
              <Link href="/courses?level=Bachelor">{t("home.essentials.bachelors.link")}</Link>
              <p>{t("home.essentials.bachelors.body")}</p>
              <div className="brackets"><span>( 3 years )</span><span>( 180 ECTS )</span></div>
            </div>
          </div>

          <div className="glass">
            <div>
              <p className="eyebrow"><Leaf /> {t("home.essentials.eyebrow")}</p>
              <h3>{doctoral} Doctoral Routes</h3>
            </div>
            <div className="glass-side">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/essentials/doctoral.jpg" alt="" width={800} height={450} loading="lazy" />
              <Link href="/courses?level=Doctorate">{t("home.essentials.doctoral.link")}</Link>
              <p>{t("home.essentials.doctoral.body")}</p>
              <div className="brackets"><span>( Doctorate )</span><span>( PhD )</span></div>
            </div>
          </div>

          <div className="glass">
            <div>
              <p className="eyebrow"><Leaf /> {t("home.essentials.eyebrow")}</p>
              <h3>{institutionCount} Institutions</h3>
            </div>
            <div className="glass-side">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/essentials/institutions.jpg" alt="" width={800} height={450} loading="lazy" />
              <Link href="/universities">{t("home.essentials.institutions.link")}</Link>
              <p>{t("home.essentials.institutions.body")}</p>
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
                <h2>{t("home.guides.title.lead")} <em>{t("home.guides.title.em")}</em></h2>
                <p className="sub">
                  {t("home.guides.sub", {
                    count: rail.length === 1 ? "One guide" : `${rail.length} guides`,
                  })}
                </p>
              </div>
              <GuideRail items={rail} />
            </div>
          </div>
        </section>
      )}

      {/* READY TO BEGIN */}
      <section className="cta-band cta-band--photo" id="cta">
        <div className="bg" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/cta/scenery.jpg" alt="" width={1920} height={1080} loading="lazy" />
          <div className="scrim" />
        </div>
        <div className="wrap">
          <h2 className="serif">{t("home.cta.title")}</h2>
          <p>{t("home.cta.body")}</p>
          <Link className="pill pill-glass" href="/contact">{t("home.cta.button")} <i>↗</i></Link>
        </div>
      </section>

      {/* STANDING NOTE */}
      <section className="note">
        <div className="wrap">
          <div>
            <h4>{t("home.note.title1")}</h4>
            <p>{t("home.note.body1")}</p>
          </div>
          <div>
            <h4>{t("home.note.title2")}</h4>
            <p>{t("home.note.body2")}</p>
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
