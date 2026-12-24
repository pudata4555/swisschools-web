/**
 * Editable site copy.
 *
 * Every string an admin can change lives here with its shipped default. The
 * database only stores the ones that have actually been changed, so an empty
 * table is a working site and "clear the box" means "put the default back".
 *
 * To make another string editable: add a field below, then use t("its.key")
 * where the string was hard-coded. Nothing else needs touching — the admin
 * screen is generated from this list.
 *
 * A few defaults contain {placeholders}. Those are filled from live catalogue
 * figures and must survive editing; each one says so in its label.
 */

export type TextField = {
  key: string;
  label: string;
  value: string;
  multiline?: boolean;
};

export type TextGroup = { group: string; fields: TextField[] };

export const SITE_TEXT: TextGroup[] = [
  {
    group: "Home — hero",
    fields: [
      { key: "home.hero.title", label: "Headline", value: "Swiss education, planned with care." },
      { key: "home.hero.cred1.label", label: "Figure 1 — label (after the count)", value: "Swiss Institutions" },
      {
        key: "home.hero.cred1.body",
        label: "Figure 1 — description",
        value: "ETH Zurich, EPFL, cantonal universities, applied sciences and hospitality schools",
        multiline: true,
      },
      { key: "home.hero.cred2.label", label: "Figure 2 — label (after the count)", value: "Programmes" },
      {
        key: "home.hero.cred2.body",
        label: "Figure 2 — description. {masters} {bachelors} {doctoral} are filled from the catalogue",
        value: "{masters} Master’s, {bachelors} Bachelor’s and {doctoral} doctoral routes",
        multiline: true,
      },
      { key: "home.hero.cred3.label", label: "Figure 3 — label", value: "Guidance from South Asia" },
      {
        key: "home.hero.cred3.body",
        label: "Figure 3 — description",
        value: "Costs in CHF and INR, and the student visa explained",
        multiline: true,
      },
      {
        key: "home.hero.note",
        label: "Intro paragraph",
        value:
          "SwisSchools helps students from India and South Asia find the programme that fits their marks and budget — then guides them through the application, funding and visa, with a counsellor they can reach.",
        multiline: true,
      },
      { key: "home.hero.cta", label: "Button", value: "Find Your Programme" },
    ],
  },
  {
    group: "Home — Why Switzerland",
    fields: [
      { key: "home.why.eyebrow", label: "Section label", value: "Why Switzerland" },
      {
        key: "home.why.statement",
        label: "Statement",
        value:
          "No two applicants are the same. The right shortlist depends on your marks, your budget and where you want to end up.",
        multiline: true,
      },
    ],
  },
  {
    group: "Home — Where students apply",
    fields: [
      { key: "home.fields.eyebrow", label: "Section label", value: "Where Students Apply" },
      {
        key: "home.fields.title",
        label: "Heading",
        value: "The institutions with the widest choice of programmes",
        multiline: true,
      },
      {
        key: "home.fields.note",
        label: "Sub-line",
        value: "Programme counts are taken live from the SwisSchools catalogue.",
      },
      {
        key: "home.fields.tile",
        label: "Under each tile. {count} is the programme count",
        value: "{count} programmes — listed on the platform today.",
      },
      { key: "home.fields.cta", label: "Button. {count} is the institution count", value: "See All {count} Universities" },
    ],
  },
  {
    group: "Home — Application journey",
    fields: [
      { key: "home.journey.eyebrow", label: "Section label", value: "Your Application Journey" },
      { key: "home.journey.title", label: "Heading", value: "Your personalised path forward" },
      {
        key: "home.journey.body",
        label: "Sub-line",
        value: "Five stages of guided support, shaped by what Swiss universities actually ask for.",
        multiline: true,
      },
      { key: "home.journey.cta", label: "Button", value: "Begin Your Journey" },
      { key: "home.journey.step1.title", label: "Stage 1 — title", value: "Profile Assessment" },
      {
        key: "home.journey.step1.body",
        label: "Stage 1 — explanation",
        value:
          "We review your marks, test scores and budget against what Swiss universities ask for, so you know where you stand before you apply.",
        multiline: true,
      },
      { key: "home.journey.step2.title", label: "Stage 2 — title", value: "Building Your Shortlist" },
      {
        key: "home.journey.step2.body",
        label: "Stage 2 — explanation",
        value:
          "A handful of programmes worth applying to, with intakes, deadlines and the total cost set out side by side.",
        multiline: true,
      },
      { key: "home.journey.step3.title", label: "Stage 3 — title", value: "Application & Documents" },
      {
        key: "home.journey.step3.body",
        label: "Stage 3 — explanation",
        value:
          "Transcripts, statements and recommendations prepared, submitted and tracked until each decision lands.",
        multiline: true,
      },
      { key: "home.journey.step4.title", label: "Stage 4 — title", value: "Funding & Student Visa" },
      {
        key: "home.journey.step4.body",
        label: "Stage 4 — explanation",
        value:
          "Scholarships, education loans and the Type D student visa, including the proof of funds the consulate expects.",
        multiline: true,
      },
      { key: "home.journey.step5.title", label: "Stage 5 — title", value: "Arrival in Switzerland" },
      {
        key: "home.journey.step5.body",
        label: "Stage 5 — explanation",
        value:
          "Accommodation, health insurance and the residence permit you register for in your first two weeks.",
        multiline: true,
      },
    ],
  },
  {
    group: "Home — The Essentials",
    fields: [
      { key: "home.essentials.eyebrow", label: "Section label (all four panels)", value: "The Essentials" },
      { key: "home.essentials.masters.link", label: "Master’s — link", value: "Browse Master’s Programmes" },
      {
        key: "home.essentials.masters.body",
        label: "Master’s — description",
        value:
          "The largest group in the catalogue. Most are one to two years, and a good share are taught in English.",
        multiline: true,
      },
      { key: "home.essentials.bachelors.link", label: "Bachelor’s — link", value: "Browse Bachelor’s Degrees" },
      {
        key: "home.essentials.bachelors.body",
        label: "Bachelor’s — description",
        value:
          "Typically three years and 180 ECTS. Public universities usually teach these in German, French or Italian.",
        multiline: true,
      },
      { key: "home.essentials.doctoral.link", label: "Doctoral — link", value: "Browse Doctoral Routes" },
      {
        key: "home.essentials.doctoral.body",
        label: "Doctoral — description",
        value:
          "Research degrees across the federal institutes and cantonal universities, usually funded as a salaried position.",
        multiline: true,
      },
      { key: "home.essentials.institutions.link", label: "Institutions — link", value: "See the Full List" },
      {
        key: "home.essentials.institutions.body",
        label: "Institutions — description",
        value:
          "Federal institutes, cantonal universities, universities of applied sciences and the hospitality schools.",
        multiline: true,
      },
    ],
  },
  {
    group: "Home — Guides",
    fields: [
      { key: "home.guides.title.lead", label: "Heading — first part", value: "Insights from" },
      { key: "home.guides.title.em", label: "Heading — italic part", value: "SwisSchools" },
      {
        key: "home.guides.sub",
        label: "Sub-line. {count} is the number of guides",
        value: "{count} published so far, written for students applying from India and South Asia.",
        multiline: true,
      },
    ],
  },
  {
    group: "Home — Closing",
    fields: [
      { key: "home.cta.title", label: "Heading", value: "Ready to Begin?" },
      {
        key: "home.cta.body",
        label: "Paragraph",
        value:
          "Counselling sessions are free and limited each week, so every student gets proper time. Tell us your marks and what you want to study, and we will come back with a shortlist.",
        multiline: true,
      },
      { key: "home.cta.button", label: "Button", value: "Request Your Free Consultation" },
      { key: "home.note.title1", label: "Footnote — heading", value: "A note on this page" },
      {
        key: "home.note.body1",
        label: "Footnote — paragraph",
        value:
          "SwisSchools provides guidance on studying in Switzerland. Admission decisions, tuition and visa outcomes rest with the universities and the Swiss authorities, and requirements change between intakes. Always confirm details with the institution before you apply.",
        multiline: true,
      },
      { key: "home.note.title2", label: "Counsellor box — heading", value: "Talk to a counsellor" },
      {
        key: "home.note.body2",
        label: "Counsellor box — paragraph",
        value:
          "A free session covers your shortlist, the entry requirements for your marks, deadlines and the visa steps.",
        multiline: true,
      },
    ],
  },
  {
    group: "Students page",
    fields: [
      { key: "students.hero.eyebrow", label: "Hero — small line above the heading", value: "For students from India and South Asia" },
      { key: "students.hero.title", label: "Hero — heading", value: "Study in Switzerland, start to finish" },
      {
        key: "students.hero.intro",
        label: "Hero — paragraph",
        value:
          "Seven steps from your first shortlist to your first week in Zurich or Lausanne. Each step says what we do for you and links to the service behind it.",
        multiline: true,
      },
      { key: "students.s1.title", label: "Step 1 — heading", value: "Sign up for free" },
      {
        key: "students.s1.body",
        label: "Step 1 \u2014 paragraph",
        value: "One account holds your shortlist, documents and applications, instead of a dozen email threads. It takes a minute.",
        multiline: true,
      },
      { key: "students.s2.title", label: "Step 2 — heading", value: "A shortlist you can act on" },
      {
        key: "students.s2.body",
        label: "Step 2 \u2014 paragraph. {institutions} comes from the catalogue",
        value: "A counsellor narrows {institutions} institutions to the handful worth applying to, with the entry bar and the full cost of each set side by side.",
        multiline: true,
      },
      { key: "students.s3.title", label: "Step 3 — heading", value: "The score your programme asks for" },
      {
        key: "students.s3.body",
        label: "Step 3 \u2014 paragraph",
        value: "Pick the test your universities accept, book a date that fits your deadline, then prepare in online or classroom batches.",
        multiline: true,
      },
      { key: "students.s4.title", label: "Step 4 — heading", value: "Apply once, track every decision" },
      {
        key: "students.s4.body",
        label: "Step 4 \u2014 paragraph",
        value: "Upload each document once and reuse it across applications. Your dashboard shows where every one stands.",
        multiline: true,
      },
      { key: "students.s5.title", label: "Step 5 — heading", value: "Know the real total, then fund it" },
      {
        key: "students.s5.body",
        label: "Step 5 \u2014 paragraph",
        value: "Tuition, living costs and the proof of funds the visa needs, in francs and rupees, then the cheapest way to cover it.",
        multiline: true,
      },
      { key: "students.s6.title", label: "Step 6 — heading", value: "Your Type D visa, rehearsed" },
      {
        key: "students.s6.body",
        label: "Step 6 \u2014 paragraph",
        value: "The documents in the order the consulate expects, and a full mock interview before the real appointment.",
        multiline: true,
      },
      { key: "students.s7.title", label: "Step 7 — heading", value: "Room, flight and pickup, before you fly" },
      {
        key: "students.s7.body",
        label: "Step 7 \u2014 paragraph",
        value: "Settle these before you land, then register for your residence permit in your first two weeks.",
        multiline: true,
      },
      { key: "students.final.title", label: "Closing — heading", value: "Register for free to get started" },
      { key: "students.final.body", label: "Closing — paragraph", value: "Your shortlist, documents and applications, in one account." },
      { key: "students.final.button", label: "Closing — button", value: "Register as a student" },
    ],
  },
];

export const DEFAULT_TEXT: Record<string, string> = Object.fromEntries(
  SITE_TEXT.flatMap((g) => g.fields.map((f) => [f.key, f.value])),
);

export type SiteText = Record<string, string>;

/** Server-side: the defaults with any admin overrides laid on top. Falls back
 *  to the defaults if the API is unreachable, so copy never disappears. */
export async function getSiteText(): Promise<SiteText> {
  const base = process.env.AUTH_API_ORIGIN || "http://127.0.0.1:4300";
  try {
    const res = await fetch(`${base}/api/site-text`, { next: { revalidate: 60 } });
    if (!res.ok) return DEFAULT_TEXT;
    const overrides = (await res.json()) as Record<string, unknown>;
    const clean: SiteText = {};
    for (const [k, v] of Object.entries(overrides)) {
      if (typeof v === "string" && v.trim() !== "") clean[k] = v;
    }
    return { ...DEFAULT_TEXT, ...clean };
  } catch {
    return DEFAULT_TEXT;
  }
}

/** t("key") with {placeholders} filled in. */
export function textReader(text: SiteText) {
  return (key: string, vars?: Record<string, string | number>) => {
    let out = text[key] ?? DEFAULT_TEXT[key] ?? "";
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        out = out.split(`{${name}}`).join(String(value));
      }
    }
    return out;
  };
}
