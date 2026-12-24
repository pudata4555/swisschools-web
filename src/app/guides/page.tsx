import type { Metadata } from "next";
import Link from "next/link";
import { getBlogs } from "@/lib/api";
import { formatDate } from "@/lib/format";
import PageIntro, { NavyCta, Stone } from "@/components/PageIntro";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Guides",
  description: "Guides on studying in Switzerland: universities, costs, scholarships, the student visa and life as a student.",
};

const ART: Record<string, string> = {
  "public-vs-private-universities-in-switzerland": "/media/guides/public-vs-private.jpg",
  "top-10-universities-in-switzerland-for-international-students": "/media/guides/top-10-universities.jpg",
};

export default async function GuidesPage() {
  const blogs = await getBlogs(30);
  return (
    <>
      <PageIntro label="Guides" title="Study in Switzerland, explained">
        <p>Practical guides on universities, costs, scholarships, the student visa and life in Switzerland, written for students from India and South Asia.</p>
      </PageIntro>

      <Stone>
        {blogs.length === 0 ? (
          <p className="text-[15px] text-ink-muted">New guides are on the way. In the meantime, a counsellor can answer your question directly.</p>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" style={{ listStyle: "none", padding: 0 }}>
            {blogs.map((b) => {
              const img = b.image || ART[b.slug];
              return (
                <li key={b._id}>
                  <Link href={`/guides/${b.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white" style={{ border: "1px solid #E8EEF6" }}>
                    {img && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt="" loading="lazy" style={{ width: "100%", aspectRatio: "16 / 10", objectFit: "cover", display: "block" }} />
                    )}
                    <div className="flex flex-1 flex-col p-6">
                      {b.createdAt && <p className="text-[12.5px] text-ink-muted">{formatDate(b.createdAt)}</p>}
                      <h2 className="mt-2 font-display text-2xl font-light italic text-navy group-hover:text-brand" style={{ lineHeight: 1.15 }}>{b.title}</h2>
                      {b.excerpt && <p className="mt-3 line-clamp-3 text-[14px] leading-relaxed text-ink-muted">{b.excerpt}</p>}
                      <span className="mt-auto pt-5 text-[13.5px] font-semibold text-navy">Read the guide ↗</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Stone>

      <NavyCta title="Have a question a guide doesn't answer?" body="Ask a counsellor. We'll answer it for your marks, your budget and your intake." href="/contact" cta="Ask a counsellor" />
    </>
  );
}
