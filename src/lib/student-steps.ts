// The seven steps on /students. Titles and intros are editable in the admin
// (site text keys students.sN.title / students.sN.body); the rest lives here.

export type StudentStep = {
  id: string;
  label: string;
  price: string;
  title: string;
  body: string;
  points: string[];
  links: { href: string; label: string; primary?: boolean }[];
  img: string;
  alt: string;
  tags?: string[];
};

export const STUDENT_STEPS: StudentStep[] = [
  {
    id: "register",
    label: "Register",
    price: "Free",
    title: "Sign up for free",
    body: "One account holds your shortlist, documents and applications, instead of a dozen email threads. It takes a minute.",
    points: [
      "Create your account with an email address.",
      "Tell us your marks, test scores and what you want to study.",
      "See the programmes you qualify for, with costs in CHF and INR.",
    ],
    links: [{ href: "/register", label: "Create your account", primary: true }],
    img: "/media/students/01-register.jpg",
    alt: "A student signing up on her laptop in a Zurich café as a tram passes outside",
  },
  {
    id: "shortlist",
    label: "Shortlist",
    price: "Free",
    title: "A shortlist you can act on",
    body: "A counsellor narrows {institutions} institutions to the handful worth applying to, with the entry bar and the full cost of each set side by side.",
    points: [
      "Send us your transcripts, any test scores and what you want to study.",
      "Get a shortlist of programmes you qualify for, entry bar and cost stated plainly.",
      "Compare intakes and deadlines before you pay any application fee.",
    ],
    links: [
      { href: "/services/university-admissions", label: "University Admissions" },
      { href: "/courses", label: "Course finder" },
    ],
    img: "/media/why-switzerland.webp",
    alt: "A student highlighting a university shortlist beside a map of the world",
  },
  {
    id: "english-tests",
    label: "English tests",
    price: "Booking help free · Classes paid, demo class free",
    title: "The score your programme asks for",
    body: "Pick the test your universities accept, book a date that fits your deadline, then prepare in online or classroom batches.",
    tags: ["IELTS", "PTE Academic", "TOEFL", "Duolingo English Test", "LanguageCert Academic"],
    points: [
      "Check which tests and scores your shortlisted programmes accept.",
      "Book your test through the official booking platform, with our help choosing a date.",
      "Prepare in small batches with weekly mock tests and trainer feedback on speaking and writing.",
    ],
    links: [
      { href: "/services/test-prep", label: "English test preparation" },
      { href: "/tools/english-score", label: "Score converter" },
    ],
    img: "/media/students/03-english-tests.jpg",
    alt: "A student in headphones practising an English listening test in a lakeside library",
  },
  {
    id: "apply",
    label: "Apply",
    price: "Free",
    title: "Apply once, track every decision",
    body: "Upload each document once and reuse it across applications. Your dashboard shows where every one stands.",
    points: [
      "Upload transcripts, certificates and your passport to your dashboard.",
      "Prepare each statement and application together with your counsellor.",
      "Follow each one from submitted to offer, with an email at every change.",
    ],
    links: [
      { href: "/services/university-admissions", label: "University Admissions" },
      { href: "/dashboard", label: "Your dashboard" },
    ],
    img: "/media/journey/03-application-documents.jpg",
    alt: "Hands sorting application documents beside a passport",
  },
  {
    id: "funding",
    label: "Funding",
    price: "Loan help free",
    title: "Know the real total, then fund it",
    body: "Tuition, living costs and the proof of funds the visa needs, in francs and rupees, then the cheapest way to cover it.",
    points: [
      "Work out the number: tuition, living costs and proof of funds.",
      "Check which scholarships and education loans you qualify for.",
      "Arrange it in order: scholarship first, then loan, then the bank proof.",
    ],
    links: [
      { href: "/services/education-loans", label: "Education Loans" },
      { href: "/scholarships", label: "Scholarships" },
      { href: "/tools/cost-calculator", label: "Cost calculator" },
    ],
    img: "/media/students/05-funding.jpg",
    alt: "A father and daughter working out study costs at a kitchen table with a mountain view",
  },
  {
    id: "visa",
    label: "Visa",
    price: "Guide free · Filing help and mock interviews paid",
    title: "Your Type D visa, rehearsed",
    body: "The documents in the order the consulate expects, and a full mock interview before the real appointment.",
    points: [
      "Prepare the file the consulate expects to see.",
      "Sit a full mock interview, recorded if you want it.",
      "Fix the weak spots, usually funding and intent.",
    ],
    links: [
      { href: "/services/mock-visa-interviews", label: "Mock Visa Interviews" },
      { href: "/guides", label: "Visa guide" },
    ],
    img: "/media/students/06-visa.jpg",
    alt: "A student holding a document folder under the arcades of Bern's old town",
  },
  {
    id: "arrival",
    label: "Arrival",
    price: "Free help",
    title: "Room, flight and pickup, before you fly",
    body: "Settle these before you land, then register for your residence permit in your first two weeks.",
    points: [],
    links: [],
    img: "/media/students/07-arrival.jpg",
    alt: "A student pulling a red suitcase along the Lausanne lakefront",
  },
];

export const ARRIVAL = [
  { title: "Accommodation", body: "Apply to halls as soon as you hold an offer, line up a fallback, and budget the deposit separately from rent.", href: "/services/accommodation", cta: "Accommodation" },
  { title: "Insurance", body: "Health cover that meets Swiss rules. The deadline and exemptions are set by your canton, so check before you fly.", href: "/services/insurance", cta: "Insurance" },
  { title: "Bank account", body: "Open a Swiss student account for your blocked funds, rent and your first salary from part-time work.", href: "/services/bank-accounts", cta: "Bank accounts" },
  { title: "Flights and pickup", body: "Book student fares to Zurich or Geneva, and plan the trip from the airport to your campus. Ask your counsellor.", href: "/contact", cta: "Ask a counsellor" },
];

export const LENDERS = {
  banks: ["State Bank of India", "Bank of Baroda", "Punjab National Bank", "Union Bank of India", "Axis Bank", "ICICI Bank", "IDFC First Bank", "Yes Bank"],
  nbfcs: ["Credila", "Avanse Financial Services", "Auxilo", "InCred", "Tata Capital", "Poonawalla Fincorp"],
};

export const INSTITUTION_TYPES = [
  { title: "Federal institutes", body: "ETH Zurich and EPFL. Research-led, highly selective." },
  { title: "Cantonal universities", body: "Zurich, Geneva, Basel, Bern and more. The widest choice of subjects." },
  { title: "Applied sciences", body: "ZHAW, FHNW, HES-SO and others. Practical degrees close to industry." },
  { title: "Hospitality schools", body: "Hotel and hospitality management, with paid internships." },
];

export const STUDENT_FAQ = [
  { q: "Is SwisSchools free?", a: "Yes. Your account, your shortlist, applying through us and help with an education loan cost you nothing. You pay only if you choose a paid service: visa filing help, English test classes or mock interviews. Application fees, deposits and tuition go directly to the university." },
  { q: "Do I need German or French?", a: "Not for most Master's programmes, many of which are taught in English. Bachelor's degrees are more often taught in the local language." },
  { q: "When should I start?", a: "Deadlines differ by university and programme, so start with your shortlist and work back from the earliest one. Many Master's deadlines for an autumn start fall between November and April." },
  { q: "Can I work while I study?", a: "Yes, within weekly limits set by Swiss rules, with more hours allowed in the holidays. Our guides explain the limits for your nationality." },
];
