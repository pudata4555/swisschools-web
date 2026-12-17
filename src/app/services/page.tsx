import type { Metadata } from "next";
import Link from "next/link";
import { SERVICES } from "@/lib/services";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Services — SwisSchools",
  description:
    "Admissions, test preparation, visa interview practice, education loans, accommodation, insurance and banking — everything we help students with, free.",
};

export default function ServicesPage() {
  return (
    <>
      <section className="bg-navy text-white">
        <div className="container-x pb-14 pt-28 lg:pb-20 lg:pt-36">
          <span className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-white/60">
            What we help with
          </span>
          <h1 className="mt-5 max-w-4xl font-display text-4xl font-light italic leading-[1.04] sm:text-5xl lg:text-6xl">
            Everything between a shortlist and a Swiss bank account
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-white/85">
            Studying in Switzerland is a sequence, and most of it has a deadline attached. These are the parts we take on
            with you. None of them costs anything.
          </p>
        </div>
      </section>

      <div className="container-x py-14 lg:py-20">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <Link
              key={s.slug}
              href={`/services/${s.slug}`}
              className="group flex flex-col bg-white p-7 transition-colors hover:bg-paper"
            >
              <h2 className="font-display text-xl font-light italic text-navy">{s.title}</h2>
              <p className="mt-2 text-[14.5px] leading-snug text-ink-soft">{s.tagline}</p>
              <p className="measure mt-4 flex-1 text-[14.5px] leading-relaxed text-ink-muted">
                {s.intro.split(". ").slice(0, 2).join(". ")}.
              </p>
              <span className="mt-5 text-[14px] font-medium text-brand">
                What this covers
                <span aria-hidden="true" className="ml-1.5 inline-block transition-transform group-hover:translate-x-0.5">↗</span>
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-12 rounded-2xl bg-navy p-8 text-white sm:p-12">
          <h2 className="max-w-3xl font-display text-2xl font-light italic sm:text-4xl">
            Not sure which of these you need?
          </h2>
          <p className="mt-4 max-w-2xl text-white/80">
            Most students need four or five of them, in an order that depends on their intake. A counsellor can map it
            against your dates in one conversation.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/contact" className="btn-primary">Book free counselling</Link>
            <Link href="/students" className="btn bg-white text-navy hover:bg-white/90">See the six steps</Link>
          </div>
        </div>
      </div>
    </>
  );
}
