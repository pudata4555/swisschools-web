"use client";

import { PageHeading } from "@/components/dashboard/DashboardShell";
import ServiceRequests from "@/components/dashboard/ServiceRequests";

export default function ServicesPage() {
  return (
    <>
      <PageHeading
        title="Service requests"
        intro="Accommodation, insurance, money transfer, travel and the rest. Ask here and a counsellor picks it up."
      />
      <ServiceRequests
        prompt="Ask for help with something"
        placeholder="For example: I start in September in Zurich and need student housing near ETH."
        emptyTitle="No requests yet"
        emptyBody="Anything you ask for above will appear here with its status and the reply from your counsellor."
      />
    </>
  );
}
