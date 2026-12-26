"use client";

import CollectionPage from "@/components/admin/CollectionPage";

const CATEGORIES = [
  ["LOAN_BANK", "Loan: bank"], ["LOAN_NBFC", "Loan: NBFC"], ["INSURANCE", "Insurance"], ["ACCOMMODATION", "Accommodation"],
  ["FOREX", "Forex"], ["TRAVEL", "Travel"], ["TEST_PREP", "Test preparation"], ["BANK_ACCOUNT", "Bank account"], ["OTHER", "Other"],
].map(([value, label]) => ({ value, label }));

export default function Page() {
  return (
    <CollectionPage
      collection="providers"
      title="Service providers"
      singular="provider"
      intro="Lenders, insurers, accommodation and other providers. Banks and NBFCs appear in the Funding step of the Students page. Contact details stay private."
      fields={[
        { key: "name", label: "Name", required: true },
        { key: "category", label: "Category", type: "select", options: CATEGORIES, required: true },
        { key: "description", label: "Description", type: "textarea" },
        { key: "highlights", label: "Highlights", type: "lines", hint: "One per line, e.g. No collateral up to INR 50 lakh." },
        { key: "website", label: "Website" },
        { key: "logoUrl", label: "Logo URL" },
        { key: "contactName", label: "Contact person (private)" },
        { key: "email", label: "Email (private)" },
        { key: "phone", label: "Phone (private)" },
        { key: "sortOrder", label: "Order", type: "number" },
        { key: "active", label: "Shown on the site", type: "bool" },
      ]}
      columns={[
        { key: "name", label: "Provider" },
        { key: "category", label: "Category", render: (r) => CATEGORIES.find((c) => c.value === r.category)?.label ?? String(r.category) },
        { key: "contactName", label: "Contact" },
      ]}
    />
  );
}
