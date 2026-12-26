"use client";

import PortalShell from "@/components/PortalShell";

export default function InstitutionShell({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell
      role="INSTITUTION"
      title="Institution portal"
      menu={[
        { href: "/institution", label: "Overview" },
        { href: "/institution/profile", label: "University page" },
        { href: "/institution/programmes", label: "Programmes" },
        { href: "/institution/applications", label: "Applications" },
      ]}
    >
      {children}
    </PortalShell>
  );
}
