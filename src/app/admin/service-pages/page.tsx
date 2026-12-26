"use client";

import CollectionPage from "@/components/admin/CollectionPage";

export default function Page() {
  return (
    <CollectionPage
      collection="services"
      title="Services"
      singular="service"
      intro="The pages under /services: admissions, test prep, visa, loans, accommodation and the rest. Changes show on the site within five minutes."
      fields={[
        { key: "title", label: "Title", required: true },
        { key: "slug", label: "Web address", hint: "swisschools.com/services/… — leave empty to make one from the title." },
        { key: "tagline", label: "One-line summary", wide: true },
        { key: "intro", label: "Introduction", type: "textarea" },
        { key: "includes", label: "What it includes", type: "lines", hint: "One item per line." },
        { key: "steps", label: "How it works", type: "steps", hint: "One step per line: Title | what happens." },
        { key: "note", label: "Practical note", type: "textarea" },
        { key: "priceNote", label: "Price", placeholder: "Free, or Classes paid, demo class free" },
        { key: "sortOrder", label: "Order", type: "number" },
        { key: "active", label: "Shown on the site", type: "bool" },
      ]}
      columns={[
        { key: "title", label: "Service" },
        { key: "slug", label: "Address" },
        { key: "priceNote", label: "Price" },
        { key: "sortOrder", label: "Order" },
      ]}
    />
  );
}
