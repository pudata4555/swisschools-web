import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogBySlug } from "@/lib/api";
import { formatDate } from "@/lib/format";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const b = await getBlogBySlug(params.slug);
  if (!b) return { title: "Guide" };
  return { title: b.title, description: b.excerpt };
}

export default async function GuideDetail({ params }: { params: { slug: string } }) {
  const b = await getBlogBySlug(params.slug);
  if (!b) notFound();

  const html = b.content && /<[a-z][\s\S]*>/i.test(b.content);
  const date = formatDate(b.createdAt);

  return (
    <article>
      {/* OPENING — the headline carries the page, as on university profiles */}
      <header className="bg-white">
        <div className="container-x max-w-4xl pb-10 pt-12 lg:pt-16">
          <nav className="text-sm text-ink-muted">
            <Link href="/guides" className="hover:text-navy">Guides</Link>
            <span className="mx-2 text-ink-soft">/</span>
            <span className="text-navy">{b.title}</span>
          </nav>
          <h1 className="mt-6 font-display text-4xl font-light italic leading-[1.02] tracking-tightest text-navy sm:text-5xl lg:text-6xl">
            {b.title}
          </h1>
          {b.excerpt && (
            <p className="mt-7 text-xl leading-[1.5] text-ink-muted sm:text-2xl">{b.excerpt}</p>
          )}
          {date && <p className="mt-7 text-sm text-ink-soft">{date}</p>}
        </div>
      </header>

      {b.image && (
        <div className="container-x max-w-5xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={b.image}
            alt={b.title}
            className="aspect-[16/7] w-full rounded-lg border border-line object-cover"
          />
        </div>
      )}

      <div className="container-x max-w-3xl py-14 lg:py-16">
        <div className="text-[17px] leading-[1.75] text-ink">
          {html ? (
            <div className="prose-rich" dangerouslySetInnerHTML={{ __html: b.content! }} />
          ) : (
            (b.content || b.excerpt || "").split("\n").filter(Boolean).map((p, i) => (
              <p key={i} className="mb-5">{p}</p>
            ))
          )}
        </div>

        <aside className="mt-14 border-t-2 border-navy pt-8">
          <h2 className="font-display text-2xl font-light italic text-navy">
            Thinking about studying in Switzerland?
          </h2>
          <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-ink-muted">
            A free session covers your shortlist, the entry requirements for your marks, deadlines and
            the visa steps.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/contact" className="btn-primary">Book free counselling</Link>
            <Link href="/guides" className="btn-ghost">More guides</Link>
          </div>
        </aside>
      </div>
    </article>
  );
}
