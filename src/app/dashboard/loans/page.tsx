import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeading } from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = { title: "Education loans" };

export default function Page() {
  return (
    <>
      <PageHeading title="Education loans" intro="Loan options for studying in Switzerland, and where your application stands." />
      <EmptyState
        title="No loan enquiry yet"
        body="We work with lenders who fund Swiss study. Start an enquiry and its progress will appear here."
        action={<Link href="/contact" className="btn-primary">Start a loan enquiry</Link>}
      />
    </>
  );
}
