"use client";

import CollectionPage from "@/components/admin/CollectionPage";

export default function Page() {
  return (
    <CollectionPage
      collection="branches"
      title="Branches"
      singular="branch"
      intro="Regions or teams. Give branch managers and counsellors a branch under Users and roles; they then see only that branch's students."
      fields={[
        { key: "name", label: "Name", required: true, placeholder: "South India" },
        { key: "region", label: "Region", placeholder: "Hyderabad, Bengaluru, Chennai" },
        { key: "description", label: "Notes", type: "textarea" },
        { key: "active", label: "Active", type: "bool" },
      ]}
      columns={[
        { key: "name", label: "Branch" },
        { key: "region", label: "Region" },
        { key: "users", label: "People", render: (r) => String((r._count as { users?: number } | undefined)?.users ?? 0) },
      ]}
    />
  );
}
