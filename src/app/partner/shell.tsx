"use client";

import PortalShell from "@/components/PortalShell";

export default function PartnerShell({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell
      role="PARTNER"
      title="Partner portal"
      menu={[
        { href: "/partner", label: "Overview" },
        { href: "/partner/students", label: "My students" },
        { href: "/partner/applications", label: "Applications" },
      ]}
    >
      {children}
    </PortalShell>
  );
}
