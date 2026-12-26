"use client";

import CollectionPage from "@/components/admin/CollectionPage";

const STATUS = [
  { value: "open", label: "Open now" },
  { value: "next-round", label: "Next round" },
  { value: "rolling", label: "Apply with admission / rolling" },
];

export default function Page() {
  return (
    <CollectionPage
      collection="scholarships"
      title="Scholarships"
      singular="scholarship"
      intro="The scholarships on /scholarships and in the Funding step of the Students page. Check amounts and deadlines each year."
      fields={[
        { key: "name", label: "Scholarship", required: true },
        { key: "provider", label: "Provider", required: true, placeholder: "ETH Zurich" },
        { key: "levels", label: "Levels", placeholder: "Master's, Doctoral" },
        { key: "status", label: "Status", type: "select", options: STATUS },
        { key: "amount", label: "Amount", wide: true },
        { key: "opensOrCloses", label: "Deadline", wide: true },
        { key: "who", label: "Who can apply", type: "textarea" },
        { key: "how", label: "How to apply", type: "textarea" },
        { key: "link", label: "Official page", wide: true },
        { key: "note", label: "Note", type: "textarea" },
        { key: "sortOrder", label: "Order", type: "number" },
        { key: "active", label: "Shown on the site", type: "bool" },
      ]}
      columns={[
        { key: "name", label: "Scholarship" },
        { key: "provider", label: "Provider" },
        { key: "status", label: "Status", render: (r) => STATUS.find((s) => s.value === r.status)?.label ?? String(r.status) },
      ]}
    />
  );
}
