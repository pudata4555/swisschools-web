import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadServices } from "@/lib/services";

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await loadServices()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const s = (await loadServices()).find((x) => x.slug === params.slug);
  if (!s) return { title: "Service" };
  return {
    title: s.title,
    description: s.tagline,
  };
}

export default async function ServicePage({ params }: { params: { slug: string } }) {
  const SERVICES = await loadServices();
  const service = SERVICES.find((x) => x.slug === params.slug);
  if (!service) notFound();

  const others = SERVICES.filter((s) => s.slug !== service.slug);

  return (
    <>
      <section className="bg-navy text-white">
        <div className="container-x pb-14 pt-28 lg:pb-20 lg:pt-36">
          <nav className="text-sm text-white/70">
            <Link href="/services" className="hover:text-white">Services</Link>
            <span className="mx-2">/</span>
            <span className="text-white/90">{service.title}</span>
          </nav>
          <h1 className="mt-6 max-w-4xl font-display text-4xl font-light italic leading-[1.04] sm:text-5xl lg:text-6xl">
            {service.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-white/85">{service.tagline}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/contact" className="btn-primary">Book free counselling</Link>
            <a href="https://wa.me/41783336264" className="btn bg-white text-navy hover:bg-white/90">
              Message on WhatsApp
            </a>
          </div>
        </div>
      </section>

      <div className="container-x grid gap-12 py-14 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-20">
        <div className="space-y-14">
          <section>
            <span className="rule" />
            <p className="measure mt-5 text-[17px] leading-relaxed text-ink">{service.intro}</p>
          </section>

          <section className="border-t border-line pt-12">
            <span className="rule" />
            <h2 className="mt-4 font-display text-2xl font-light italic text-navy sm:text-3xl">What this covers</h2>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {service.includes.map((item) => (
                <li key={item} className="py-3 text-[15px] leading-relaxed text-ink">{item}</li>
              ))}
            </ul>
          </section>

          <section className="border-t border-line pt-12">
            <span className="rule" />
            <h2 className="mt-4 font-display text-2xl font-light italic text-navy sm:text-3xl">How it works</h2>
            <ol className="mt-6 space-y-6">
              {service.steps.map((step, i) => (
                <li key={step.title} className="grid gap-1 sm:grid-cols-[2.5rem_minmax(0,1fr)]">
                  <span className="font-display text-lg italic text-brand">{i + 1}</span>
                  <div>
                    <h3 className="font-display text-base font-medium text-navy">{step.title}</h3>
                    <p className="measure mt-1 text-[15px] leading-relaxed text-ink-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {service.note && (
            <section className="border-t border-line pt-12">
              <p className="measure text-[14px] leading-relaxed text-ink-soft">{service.note}</p>
            </section>
          )}
        </div>

        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="panel p-6">
            <h2 className="font-display text-lg font-light italic text-navy">Talk it through</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              A counsellor can tell you in one conversation whether this applies to you, and what it would involve in your case.
            </p>
            <Link href="/contact" className="btn-primary mt-5 w-full">Book free counselling</Link>
          </div>

          <div className="panel p-6">
            <h2 className="font-display text-lg font-light italic text-navy">Other services</h2>
            <ul className="mt-3 divide-y divide-line">
              {others.map((s) => (
                <li key={s.slug}>
                  <Link href={`/services/${s.slug}`} className="block py-2.5 text-[14.5px] text-ink-muted transition-colors hover:text-navy">
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
