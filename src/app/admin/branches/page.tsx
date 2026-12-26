"use client";

import CollectionPage from "@/components/admin/CollectionPage";

export default function Page() {
  return (
    <CollectionPage
      collection="branches"
      title="Branches"
      singular="branch"
      intro="Regions or teams. Give branch managers and counsellors a branch under Users and roles; they then see only that branch's students and leads. New enquiries come to the branch whose areas include the student's city, state or country."
      fields={[
        { key: "name", label: "Name", required: true, placeholder: "South India" },
        { key: "region", label: "Region", placeholder: "Hyderabad, Bengaluru, Chennai" },
        {
          key: "areas",
          label: "Areas this branch takes enquiries from",
          type: "lines",
          placeholder: "Hyderabad\nKarnataka\nTamil Nadu\nSri Lanka",
          hint: "One per line: a city, an Indian state or a country. A city beats a state, and a state beats a country, so a Mumbai branch wins over a Maharashtra branch.",
        },
        { key: "isDefault", label: "Default branch: takes enquiries no other branch matches", type: "bool" },
        { key: "autoAssign", label: "Give each new enquiry to the branch counsellor with the fewest open leads", type: "bool", defaultOn: true },
        { key: "description", label: "Notes", type: "textarea" },
        { key: "active", label: "Active", type: "bool" },
      ]}
      columns={[
        { key: "name", label: "Branch" },
        { key: "areas", label: "Areas", render: (r) => {
          const list = String(r.areas ?? "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
          return (r.isDefault ? "Default · " : "") + (list.length ? list.slice(0, 4).join(", ") + (list.length > 4 ? ` +${list.length - 4}` : "") : "None yet");
        } },
        { key: "users", label: "People", render: (r) => String((r._count as { users?: number } | undefined)?.users ?? 0) },
        { key: "leads", label: "Leads", render: (r) => String((r._count as { leads?: number } | undefined)?.leads ?? 0) },
      ]}
    />
  );
}
