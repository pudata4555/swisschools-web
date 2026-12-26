"use client";

import CollectionPage from "@/components/admin/CollectionPage";

export default function Page() {
  return (
    <CollectionPage
      collection="agencies"
      title="Partner agencies"
      singular="agency"
      intro="Recruitment agents who send students. Create a Partner login for each agent under Users and roles and link it to their agency."
      fields={[
        { key: "name", label: "Agency name", required: true },
        { key: "contactName", label: "Main contact" },
        { key: "email", label: "Email" },
        { key: "phone", label: "Phone" },
        { key: "city", label: "City" },
        { key: "country", label: "Country", placeholder: "India" },
        { key: "website", label: "Website" },
        { key: "notes", label: "Notes (agreement, commission)", type: "textarea" },
        { key: "active", label: "Active", type: "bool" },
      ]}
      columns={[
        { key: "name", label: "Agency" },
        { key: "city", label: "City" },
        { key: "contactName", label: "Contact" },
        { key: "users", label: "Logins and students", render: (r) => String((r._count as { users?: number } | undefined)?.users ?? 0) },
      ]}
    />
  );
}
