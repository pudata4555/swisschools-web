import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeading } from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = { title: "Tasks and follow-ups" };

export default function Page() {
  return (
    <>
      <PageHeading title="Tasks and follow-ups" intro="What you need to do next, and when your counsellor will check in." />
      <EmptyState
        title="Nothing due right now"
        body="Deadlines, document requests and counselling follow-ups will show up here as your application moves along."
        action={<Link href="/contact" className="btn-primary">Book a session</Link>}
      />
    </>
  );
}
