import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeading } from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = { title: "Service requests" };

export default function Page() {
  return (
    <>
      <PageHeading title="Service requests" intro="Accommodation, airport pickup, forex, insurance and the other help we arrange." />
      <EmptyState
        title="No service requests"
        body="Ask for help with accommodation, insurance, forex or travel, and each request will be tracked here."
        action={<Link href="/contact" className="btn-primary">Request a service</Link>}
      />
    </>
  );
}
