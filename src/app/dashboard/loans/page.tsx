"use client";

import Link from "next/link";
import { PageHeading } from "@/components/dashboard/DashboardShell";
import ServiceRequests from "@/components/dashboard/ServiceRequests";

export default function LoansPage() {
  return (
    <>
      <PageHeading
        title="Education loans"
        intro="What you need to borrow, what you can borrow against, and getting the proof of funds in place before your visa appointment."
      />
      <ServiceRequests
        only="LOAN"
        prompt="Ask about a loan"
        placeholder="For example: tuition is CHF 1,600 a year plus living costs, and we can offer property as collateral."
        emptyTitle="No loan requests yet"
        emptyBody="Ask above and a counsellor will come back with what you could borrow, against what, and in what order to arrange it."
      />
      <p className="measure mt-10 border-t border-line pt-6 text-[14px] leading-relaxed text-ink-soft">
        We are not a lender and we do not give financial advice. We explain the options and the timing so you can decide.{" "}
        <Link href="/services/education-loans" className="underline hover:text-navy">
          How this works
        </Link>
      </p>
    </>
  );
}
