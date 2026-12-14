import Link from "next/link";

const COLS = [
  {
    title: "Explore",
    links: [
      { href: "/universities", label: "Universities" },
      { href: "/courses", label: "Courses" },
      { href: "/scholarships", label: "Scholarships" },
      { href: "/guides", label: "Guides" },
    ],
  },
  {
    title: "Tools",
    links: [
      { href: "/tools/cost-calculator", label: "Cost calculator" },
      { href: "/tools/eligibility", label: "Eligibility checker" },
      { href: "/tools/compare", label: "Compare universities" },
      { href: "/tools", label: "All tools" },
    ],
  },
  {
    title: "SwisSchools",
    links: [
      { href: "/students", label: "For students" },
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact" },
      { href: "/partners", label: "Partners" },
      { href: "/institutions", label: "Institutions" },
      { href: "/login", label: "Student login" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-24 bg-navy text-white">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-white.png" alt="SwisSchools" className="h-9 w-auto" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/70">
            Guidance for international students who want to study in Switzerland:
            universities, programmes, costs, scholarships and the student visa.
          </p>
          <div className="mt-6 space-y-1 text-sm">
            <a href="mailto:contact@swisschools.com" className="block text-white/85 hover:text-white">contact@swisschools.com</a>
            <a href="tel:+41783336264" className="block text-white/85 hover:text-white">+41 78 333 62 64</a>
          </div>
        </div>

        {COLS.map((col) => (
          <div key={col.title}>
            <h4 className="font-display text-sm font-medium text-white">{col.title}</h4>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-white/70 hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col justify-between gap-2 py-5 text-xs text-white/50 sm:flex-row">
          <span>© {new Date().getFullYear()} SwisSchools. All rights reserved.</span>
          <span>Your global education journey</span>
        </div>
      </div>
    </footer>
  );
}
