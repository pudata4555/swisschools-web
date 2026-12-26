/**
 * Scholarships open to international students at Swiss institutions.
 *
 * Every entry was checked against the provider's own page or a recent listing
 * on 24 December 2026. Amounts and dates change every cycle: when one is
 * updated, update `checked` too. `status` is worked out from `opensOrCloses`
 * by hand, not computed, so review it whenever the list is edited.
 */

export type ScholarshipLevel = "Bachelor's" | "Master's" | "PhD" | "Research";

export type Scholarship = {
  slug: string;
  name: string;
  provider: string;
  levels: ScholarshipLevel[];
  /** What it pays, as the provider states it. */
  amount: string;
  /** Who it is for, in one line. */
  who: string;
  /** How you apply, in one line. */
  how: string;
  /** The current or next deadline, in plain words. */
  opensOrCloses: string;
  status: "open" | "next-round" | "rolling";
  link: string;
  /** Anything a student would be caught out by. */
  note?: string;
};

export const SCHOLARSHIPS_CHECKED = "24 December 2026";

export const SCHOLARSHIPS: Scholarship[] = [
  {
    slug: "unige-excellence-master",
    name: "Excellence Master Fellowships",
    provider: "University of Geneva, Faculty of Science",
    levels: ["Master's"],
    amount: "CHF 10,000 to 15,000 a year, with no teaching duties",
    who: "Outstanding graduates of any university starting a Master of Science at Geneva",
    how: "Apply to the Faculty with transcripts, a motivation letter and two professors' references",
    opensOrCloses: "Closes 28 February each year",
    status: "open",
    link: "https://www.unige.ch/sciences/en/enseignements/formations/masters/excellencemasterfellowships/",
    note: "Students who have already started a Master's at the Faculty can no longer apply.",
  },
  {
    slug: "geneva-academy-llm-mas",
    name: "LLM and MAS Scholarship",
    provider: "Geneva Academy of International Humanitarian Law and Human Rights",
    levels: ["Master's"],
    amount: "Full tuition plus living expenses for 10 months",
    who: "Applicants to the Geneva Academy's LLM or MAS in international humanitarian law and human rights",
    how: "Apply for the scholarship with your programme application",
    opensOrCloses: "Closes 17 January 2027",
    status: "open",
    link: "https://www.geneva-academy.ch",
  },
  {
    slug: "eth-esop",
    name: "Excellence Scholarship & Opportunity Programme (ESOP)",
    provider: "ETH Zurich",
    levels: ["Master's"],
    amount: "CHF 13,500 a semester from autumn 2027, plus a full tuition waiver",
    who: "Students in the top 10% of their Bachelor's, starting any ETH Master's",
    how: "Apply through ETH's eApply with your Master's application, adding a pre-proposal for your thesis",
    opensOrCloses: "Next window 1 to 30 November 2027, for autumn 2028",
    status: "next-round",
    link: "https://ethz.ch/en/studies/financial/scholarships/excellencescholarship.html",
    note: "Paid for the regular length of the Master's, three or four semesters. Not open to anyone already holding or enrolled in an ETH Master's.",
  },
  {
    slug: "epfl-master-excellence",
    name: "Master Excellence Fellowships",
    provider: "EPFL",
    levels: ["Master's"],
    amount: "CHF 10,000 a semester for up to four semesters, plus guaranteed housing",
    who: "Anyone applying to an EPFL Master's with outstanding results",
    how: "Tick the fellowship box on EPFL's Master's application form; references follow by 31 January",
    opensOrCloses: "Next deadline 15 December 2027, for autumn 2028",
    status: "next-round",
    link: "https://www.epfl.ch/education/master/master-excellence-fellowships",
    note: "Only applications paid for and validated by 15 December are considered. Tuition and rent are still yours to pay.",
  },
  {
    slug: "unil-master-grants",
    name: "UNIL Master's Grants",
    provider: "University of Lausanne",
    levels: ["Master's"],
    amount: "CHF 1,600 a month for the standard length of the Master's",
    who: "Graduates of a foreign university with very high results; around ten awarded a year",
    how: "Send the grant form to UNIL's Office for Social Affairs, separately from your admission",
    opensOrCloses: "Next deadline 1 November 2027, for autumn 2028",
    status: "next-round",
    link: "https://unil.ch/international/en/home/menuinst/etudiants-internationaux/etudiantes-internationaux-reguliers/bourses-master-de-lunil.html",
    note: "Every grant holder is guaranteed a room with the Lausanne student housing foundation.",
  },
  {
    slug: "iheid-financial-aid",
    name: "Master's Financial Aid",
    provider: "Geneva Graduate Institute",
    levels: ["Master's"],
    amount: "Full or partial scholarships and tuition reductions",
    who: "Master's applicants with strong results and documented financial need; about 10 to 15% of new students receive aid",
    how: "Apply for financial aid at the same time as your admission application",
    opensOrCloses: "With your admission application",
    status: "rolling",
    link: "https://www.graduateinstitute.ch/tuition-fees-financial-aid-packages",
    note: "Non-EU students may not work in their first six months in Switzerland, so aid matters more early on.",
  },
  {
    slug: "usi-first-year-master",
    name: "First-year Master's scholarships",
    provider: "Università della Svizzera italiana (USI), Lugano",
    levels: ["Master's"],
    amount: "Covers first-year tuition; ten awarded a year",
    who: "Students who lived abroad when they finished school, starting a USI Master's in economics, informatics or communication",
    how: "Apply online after admission",
    opensOrCloses: "Around 31 July before you start",
    status: "next-round",
    link: "https://www.usi.ch/en/grants/34293",
    note: "USI tuition rises to CHF 5,000 a semester for students starting from 2027/28.",
  },
  {
    slug: "hsg-starr",
    name: "Starr International Foundation Excellence Scholarship",
    provider: "University of St.Gallen (HSG)",
    levels: ["Master's"],
    amount: "Tuition support; 17 awarded to foreign Master's students in 2024",
    who: "Talented foreign students with a recognised foreign Bachelor's, in an English-taught HSG Master's",
    how: "Through HSG's Advice Center for Study Funding once enrolled",
    opensOrCloses: "Ask HSG for the current call",
    status: "rolling",
    link: "https://www.unisg.ch/en/studying/orientation/advice-and-support/financing-your-studies/hsg-funds-and-excellence-scholarships/",
    note: "HSG's Best Talents Programme is limited to EU and EFTA nationals, so it does not apply to Indian applicants.",
  },
  {
    slug: "ehl-foundation",
    name: "EHL Foundation and Hirschmann Foundation support",
    provider: "EHL Hospitality Business School",
    levels: ["Bachelor's", "Master's"],
    amount: "Grants and loans; amounts set case by case",
    who: "EHL students with proven financial need; the Hirschmann award adds above-average Bachelor's results for the Master's in Hospitality Management",
    how: "Apply to EHL's scholarship foundation",
    opensOrCloses: "Ask EHL for the current call",
    status: "rolling",
    link: "https://gs.ehl.edu/scholarships-financial-aid",
  },
  {
    slug: "swiss-government-excellence",
    name: "Swiss Government Excellence Scholarships",
    provider: "Swiss Confederation (SERI and FCS)",
    levels: ["PhD", "Research"],
    amount: "CHF 2,450 a month (2027-28)",
    who: "Postgraduate researchers holding a Master's, with a supervisor at a Swiss university; maximum age 35",
    how: "Apply through the Swiss embassy in your country",
    opensOrCloses: "Next call from August 2027, for 2028-29; India's 2027-28 deadline was 10 November 2026",
    status: "next-round",
    link: "https://www.sbfi.admin.ch/scholarships_en",
    note: "Not for Master's study. No postdoctoral scholarships are awarded from 2027-28.",
  },
];

/** Scholarships from the admin, mapped to this shape; the list above until the admin has any. */
export async function loadScholarships(): Promise<Scholarship[]> {
  const { getContent } = await import("./api");
  const rows = await getContent<import("./api").ScholarshipRow>("scholarships");
  if (!rows) return SCHOLARSHIPS;
  return rows.map((r) => ({
    slug: r.slug,
    name: r.name,
    provider: r.provider,
    levels: (r.levels ?? "").split(",").map((x) => x.trim()).filter(Boolean) as Scholarship["levels"],
    amount: r.amount ?? "",
    who: r.who ?? "",
    how: r.how ?? "",
    opensOrCloses: r.opensOrCloses ?? "",
    status: (["open", "next-round", "rolling"].includes(r.status) ? r.status : "open") as Scholarship["status"],
    link: r.link ?? "",
    note: r.note ?? undefined,
  }));
}
