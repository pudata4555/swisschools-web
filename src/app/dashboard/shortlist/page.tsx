import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeading } from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = { title: "My shortlist" };

export default function Page() {
  return (
    <>
      <PageHeading title="My shortlist" intro="The Swiss programmes you have saved, so you can compare them side by side." />
      <EmptyState
        title="Your shortlist is empty"
        body="Save programmes while you browse and they will be collected here for comparison."
        action={<Link href="/courses" className="btn-primary">Browse programmes</Link>}
      />
    </>
  );
}
