import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeading } from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = { title: "My applications" };

export default function Page() {
  return (
    <>
      <PageHeading title="My applications" intro="Every university application you start with SwisSchools, with its status and what is needed next." />
      <EmptyState
        title="No applications yet"
        body="Once you apply to a Swiss university through SwisSchools, each application and its status will appear here."
        action={<Link href="/courses" className="btn-primary">Find programmes</Link>}
      />
    </>
  );
}
