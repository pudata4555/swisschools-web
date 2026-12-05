import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeading } from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = { title: "Documents" };

export default function Page() {
  return (
    <>
      <PageHeading title="Documents" intro="Transcripts, test scores, passport and the other files universities ask for." />
      <EmptyState
        title="No documents uploaded"
        body="Upload your transcripts, English test scores and passport once, and reuse them across applications."
        action={<Link href="/contact" className="btn-primary">Ask what to prepare</Link>}
      />
    </>
  );
}
