"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { PageHeading } from "@/components/dashboard/DashboardShell";

const STEPS = [
  { title: "Build your shortlist", body: "Browse Swiss universities and save the programmes that fit your marks and budget.", href: "/courses", cta: "Find programmes" },
  { title: "Check what you need", body: "Entry requirements, English scores and the documents each university asks for.", href: "/tools/eligibility", cta: "Check eligibility" },
  { title: "Work out the cost", body: "Tuition and living costs in CHF, with an INR view for planning from home.", href: "/tools/cost-calculator", cta: "Open the calculator" },
  { title: "Talk to a counsellor", body: "A free session to go through your shortlist, deadlines, scholarships and the visa.", href: "/contact", cta: "Book counselling" },
];

export default function DashboardHome() {
  const { student } = useAuth();
  const firstName = student?.fullName.split(" ")[0] ?? "there";

  return (
    <>
      <PageHeading
        title={`Welcome, ${firstName}`}
        intro="This is where your Swiss application comes together. Start with your shortlist, then work through the steps below."
      />

      <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {STEPS.map((s) => (
          <div key={s.href} className="border-t-2 border-navy pt-5">
            <h2 className="font-display text-lg font-bold text-navy">{s.title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{s.body}</p>
            <Link
              href={s.href}
              className="mt-3 inline-block text-[14px] font-semibold text-navy underline decoration-brand decoration-2 underline-offset-8 hover:text-brand"
            >
              {s.cta}
            </Link>
          </div>
        ))}
      </div>

      <div className="mt-12 border-l-4 border-brand bg-white py-6 pl-6">
        <h2 className="font-display text-lg font-bold text-navy">Need help with something specific?</h2>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-muted">
          Counsellors can help with applications, scholarships, education loans, the Swiss student visa and
          accommodation.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/contact" className="btn-primary">Book free counselling</Link>
          <a href="https://wa.me/41783336264" className="btn-outline">Message on WhatsApp</a>
        </div>
      </div>
    </>
  );
}
