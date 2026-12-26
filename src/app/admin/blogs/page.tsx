"use client";

import CollectionPage from "@/components/admin/CollectionPage";

export default function Page() {
  return (
    <CollectionPage
      collection="blogs"
      title="Blogs and guides"
      singular="post"
      activeKey="published"
      intro="Posts on /guides and the home page. Write the body in HTML (headings as <h2>, paragraphs as <p>). Unpublished posts stay hidden."
      fields={[
        { key: "title", label: "Title", required: true, wide: true },
        { key: "slug", label: "Web address", hint: "swisschools.com/guides/… — leave empty to make one from the title." },
        { key: "author", label: "Author" },
        { key: "excerpt", label: "Summary", type: "textarea", hint: "Shown on the guides list." },
        { key: "body", label: "Body (HTML)", type: "html", placeholder: "<h2>Heading</h2>\n<p>Paragraph…</p>" },
        { key: "coverUrl", label: "Cover image URL", wide: true },
        { key: "tags", label: "Tags", placeholder: "visa, costs" },
        { key: "publishedAt", label: "Publish date", type: "date" },
        { key: "published", label: "Published", type: "bool" },
      ]}
      columns={[
        { key: "title", label: "Post" },
        { key: "author", label: "Author" },
        { key: "publishedAt", label: "Date", render: (r) => (r.publishedAt ? String(r.publishedAt).slice(0, 10) : "—") },
      ]}
    />
  );
}
