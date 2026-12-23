"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { PageHeading } from "@/components/dashboard/DashboardShell";
import { Skeleton, StatusPill, formatDate, useApiData } from "@/components/dashboard/data";

type Summary = {
  counts: { shortlist: number; applications: number; documents: number; openTasks: number; openServices: number };
  recentApplications: {
    id: number;
    reference: string;
    status: string;
    intake?: string | null;
    updatedAt: string;
    programme: { name: string; slug: string; university?: { name: string } | null };
  }[];
};

/** Shown to a student who has not started yet. */
const STEPS = [
  { title: "Build your shortlist", body: "Browse Swiss universities and save the programmes that fit your marks and budget.", href: "/courses", cta: "Find programmes" },
  { title: "Check what you need", body: "Entry requirements, English scores and the documents each university asks for.", href: "/tools/eligibility", cta: "Check eligibility" },
  { title: "Work out the cost", body: "Tuition and living costs in CHF, with an INR view for planning from home.", href: "/tools/cost-calculator", cta: "Open the calculator" },
  { title: "Talk to a counsellor", body: "A free session to go through your shortlist, deadlines, scholarships and the visa.", href: "/contact", cta: "Book counselling" },
];

const TILES: { key: keyof Summary["counts"]; label: string; href: string }[] = [
  { key: "applications", label: "Applications", href: "/dashboard/applications" },
  { key: "shortlist", label: "Saved programmes", href: "/dashboard/shortlist" },
  { key: "documents", label: "Documents", href: "/dashboard/documents" },
  { key: "openTasks", label: "Tasks to do", href: "/dashboard/tasks" },
  { key: "openServices", label: "Open requests", href: "/dashboard/services" },
];

export default function DashboardHome() {
  const { student } = useAuth();
  const firstName = student?.fullName.split(" ")[0] ?? "there";
  const state = useApiData<Summary>("/summary");

  const started =
    state.data != null &&
    Object.values(state.data.counts).some((n) => n > 0);

  return (
    <>
      <PageHeading
        title={`Welcome, ${firstName}`}
        intro={
          started
            ? "Where your Swiss application stands today."
            : "This is where your Swiss application comes together. Start with your shortlist, then work through the steps below."
        }
      />

      {state.loading && !state.data && <Skeleton rows={2} />}

      {state.data && started && (
        <>
          <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
            {TILES.map((t) => (
              <Link key={t.key} href={t.href} className="bg-white p-5 transition-colors hover:bg-paper">
                <div className="font-display text-3xl font-light text-navy">{state.data!.counts[t.key]}</div>
                <div className="mt-1 text-[13px] leading-snug text-ink-soft">{t.label}</div>
              </Link>
            ))}
          </div>

          {state.data.counts.openTasks > 0 && (
            <p className="mt-5 text-[14.5px] text-ink-muted">
              You have {state.data.counts.openTasks} thing{state.data.counts.openTasks === 1 ? "" : "s"} to do.{" "}
              <Link href="/dashboard/tasks" className="font-medium text-brand underline underline-offset-4">
                See what is needed
              </Link>
            </p>
          )}

          {state.data.recentApplications.length > 0 && (
            <section className="mt-12 border-t border-line pt-8">
              <h2 className="font-display text-xl font-light italic text-navy">Latest applications</h2>
              <ul className="mt-5">
                {state.data.recentApplications.map((a) => (
                  <li key={a.id} className="border-t border-line py-4 first:border-t-0 first:pt-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusPill status={a.status} />
                      <span className="font-mono text-[12.5px] text-ink-soft">{a.reference}</span>
                      {formatDate(a.updatedAt) && <span className="text-[13px] text-ink-soft">{formatDate(a.updatedAt)}</span>}
                    </div>
                    <p className="mt-1.5 text-[15px] text-navy">{a.programme.name}</p>
                    <p className="text-[13.5px] text-ink-muted">{a.programme.university?.name}</p>
                  </li>
                ))}
              </ul>
              <Link href="/dashboard/applications" className="btn-outline mt-6">
                All applications
              </Link>
            </section>
          )}
        </>
      )}

      {state.data && !started && (
        <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {STEPS.map((s) => (
            <div key={s.href} className="border-t-2 border-navy pt-5">
              <h2 className="font-display text-lg font-bold text-navy">{s.title}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{s.body}</p>
              <Link href={s.href} className="mt-3 inline-block text-[14.5px] font-medium text-brand underline underline-offset-4">
                {s.cta}
              </Link>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
