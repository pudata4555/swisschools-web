/**
 * The services shown in the Students menu, and the pages behind them.
 *
 * One definition drives three things: the dropdown, the services index, and
 * each service page. Adding a service means adding an entry here.
 *
 * Copy is deliberately free of figures we cannot stand behind — no interest
 * rates, no rent averages, no partner names. Anything a student needs a real
 * number for ends at a counsellor, which is the service.
 */

export type Service = {
  slug: string;
  title: string;
  /** One line, shown under the title in the menu. */
  tagline: string;
  intro: string;
  includes: string[];
  steps: { title: string; body: string }[];
  /** Shown on the service page as the practical caveat. */
  note?: string;
};

export const SERVICES: Service[] = [
  {
    slug: "university-admissions",
    title: "University Admissions",
    tagline: "Shortlist, apply and get offers with a counsellor",
    intro:
      "Switzerland admits on fit, not volume. A cantonal university, a federal institute and a hospitality school each judge an application differently, and applying to the wrong set is the commonest way a strong student ends up without an offer. We build the shortlist around your marks, your budget and where you want to work afterwards, then take the applications through with you.",
    includes: [
      "A shortlist drawn from the programmes you actually qualify for",
      "An honest read on where you are a strong candidate and where you are a stretch",
      "Deadlines and intakes mapped against your test dates",
      "Documents checked before submission, not after rejection",
      "Help answering a university's questions once an offer is in play",
    ],
    steps: [
      { title: "Send us your marks", body: "Transcripts, any test scores you already have, and what you want to study." },
      { title: "Get a shortlist", body: "Programmes you qualify for, with the entry bar and the cost of each stated plainly." },
      { title: "Apply together", body: "We prepare each application with you and track it to a decision." },
    ],
  },
  {
    slug: "test-prep",
    title: "Test Prep",
    tagline: "IELTS, TOEFL, PTE and the tests your programme asks for",
    intro:
      "Most English-taught programmes in Switzerland want proof of English, and several want a specific band in each section rather than an overall score. Some German- and French-taught programmes want a language certificate instead. We work out which test your shortlist needs, what score clears it, and get you coaching for the gap.",
    includes: [
      "Which test your shortlist actually requires, and the score that clears it",
      "Coaching for IELTS, TOEFL, PTE and Duolingo",
      "German and French preparation where the programme is taught in those languages",
      "A test date that lands before your application deadline, not after",
      "A second attempt planned in, if the first score falls short",
    ],
    steps: [
      { title: "Check the requirement", body: "Per programme, including the per-section minimums that trip people up." },
      { title: "Sit a diagnostic", body: "So the preparation targets the sections that need it." },
      { title: "Book and prepare", body: "Coaching to the date, with the deadline working backwards from your application." },
    ],
  },
  {
    slug: "mock-visa-interviews",
    title: "Mock Visa Interviews",
    tagline: "Practise the questions before the appointment",
    intro:
      "The Swiss student visa involves an interview at the embassy or consulate, and it turns on whether your plan holds together: why this programme, how it is funded, and what you intend to do afterwards. The questions are not hostile, but they are specific, and a vague answer about funding is the one that causes trouble.",
    includes: [
      "A practice interview with the questions actually asked",
      "Your funding story checked against the documents you are submitting",
      "Feedback on the answers that sound rehearsed or evasive",
      "What to bring, and how the documents are expected to be presented",
      "A second run if the first leaves gaps",
    ],
    steps: [
      { title: "Prepare the file", body: "We go through the documents the consulate expects to see." },
      { title: "Sit the mock", body: "A full run of the interview, recorded if you want it." },
      { title: "Fix the weak spots", body: "Usually funding and intent — the two the interview probes hardest." },
    ],
    note:
      "We prepare you for the interview. The decision is the consulate's, and no one can promise an outcome.",
  },
  {
    slug: "education-loans",
    title: "Education Loans",
    tagline: "Check what you can borrow, in minutes",
    intro:
      "Switzerland is expensive, and the visa itself requires you to show funds before you arrive. Most families fund a Swiss degree with a mix of savings, an education loan and, where it exists, a scholarship. We help you work out what you need, what you can borrow against, and in what order to arrange it.",
    includes: [
      "A quick read on what you could borrow and against what security",
      "The total you need to show, tuition and living costs together",
      "Collateral and non-collateral routes explained, with the trade-offs",
      "Timing, so the funds are in place before the visa appointment",
      "Scholarships checked first, because they reduce what you borrow",
    ],
    steps: [
      { title: "Work out the number", body: "Tuition, living costs and the proof-of-funds the visa requires." },
      { title: "Check eligibility", body: "What you qualify for, and what each route would cost you over the term." },
      { title: "Arrange it in order", body: "Scholarship first, then loan, then the proof the consulate wants." },
    ],
    note:
      "We are not a lender and we do not give financial advice. We explain the options and the timing so you can decide.",
  },
  {
    slug: "accommodation",
    title: "Accommodation",
    tagline: "Halls, shared flats and what they really cost",
    intro:
      "Student housing in Zurich, Geneva and Lausanne is tight, and the cheap options go early. University halls are the best value where you can get them, but places are limited and often allocated well before term. We help you apply in the right order and budget for the deposit, which catches people out.",
    includes: [
      "University halls, where your institution offers them, and when to apply",
      "Shared flats and the student housing associations worth approaching",
      "What a deposit typically costs, and when you have to produce it",
      "Registering your address once you arrive, which the permit requires",
      "Temporary options if term starts before a permanent place comes through",
    ],
    steps: [
      { title: "Apply to halls early", body: "Usually as soon as you hold an offer, not when you arrive." },
      { title: "Line up a fallback", body: "Because halls are limited and allocation is not guaranteed." },
      { title: "Budget the deposit", body: "It is separate from rent and usually due before you move in." },
    ],
  },
  {
    slug: "insurance",
    title: "Insurance",
    tagline: "Health and travel cover that meets Swiss rules",
    intro:
      "Health insurance is compulsory in Switzerland, and you are expected to arrange it within three months of arriving. Students can sometimes be exempted if their home or travel cover is judged equivalent, but the rules differ by canton and the exemption has to be applied for. Getting this wrong means being enrolled automatically on a plan you did not choose.",
    includes: [
      "What your canton requires, and by when",
      "Whether an exemption is realistic in your case, and how to apply for one",
      "Travel cover for the journey and the first weeks",
      "What student plans typically cover and what they leave out",
      "The paperwork the permit process expects to see",
    ],
    steps: [
      { title: "Check the canton", body: "The deadline and the exemption rules are cantonal, not national." },
      { title: "Decide before you fly", body: "Arranging cover from India is usually simpler than from a Swiss address." },
      { title: "Keep the proof", body: "You will be asked for it, for the permit and by the university." },
    ],
    note:
      "Insurance rules are set by your canton of residence and change. Confirm the current requirement with your canton before you commit.",
  },
  {
    slug: "bank-accounts",
    title: "Bank Accounts",
    tagline: "A Swiss account, and the proof of funds you need first",
    intro:
      "Two separate things get confused here. Before the visa, you have to show you can fund your studies — that proof usually sits in an account at home. After you arrive, you open a Swiss account to receive any stipend, pay rent and set up the standing orders Swiss life runs on. We help with both, in that order.",
    includes: [
      "The proof-of-funds the consulate expects, and the form it should take",
      "Which Swiss banks offer student accounts and what they ask for",
      "What you need in hand to open one: permit, address registration, matriculation",
      "Transferring money in without losing a chunk to charges",
      "What to arrange before you fly and what has to wait until you arrive",
    ],
    steps: [
      { title: "Prove the funds", body: "In the form the consulate accepts, before the visa appointment." },
      { title: "Register on arrival", body: "Address registration and matriculation usually come first." },
      { title: "Open the account", body: "Then set up rent and the standing orders you will need." },
    ],
  },
];

export const getService = (slug: string) => SERVICES.find((s) => s.slug === slug);

/** Services from the admin, mapped to this shape; the list above until the admin has any. */
export async function loadServices(): Promise<Service[]> {
  const { getContent } = await import("./api");
  const rows = await getContent<import("./api").ServicePageRow>("services");
  if (!rows) return SERVICES;
  return rows.map((r) => {
    let steps: Service["steps"] = [];
    try { steps = r.steps ? JSON.parse(r.steps) : []; } catch { steps = []; }
    return {
      slug: r.slug,
      title: r.title,
      tagline: r.tagline ?? "",
      intro: r.intro ?? "",
      includes: (r.includes ?? "").split("\n").map((x) => x.trim()).filter(Boolean),
      steps: Array.isArray(steps) ? steps : [],
      note: r.note ?? undefined,
    };
  });
}
