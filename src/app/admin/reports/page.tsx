"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, STAGE_LABELS, LEAD_STAGES, type LeadStage } from "@/lib/admin-api";
import { controlClass, ErrorNote, Loading, PageHead } from "@/components/admin/ui";

type Reports = {
  days: number;
  leads: {
    total: number;
    won: number;
    lost: number;
    conversion: number | null;
    byStage: Record<string, number>;
    bySource: Record<string, number>;
  };
  applications: { total: number; byStatus: Record<string, number> };
  students: { joined: number };
  workload: { id: number | null; fullName: string; openLeads: number; openApplications: number }[];
  attention: { overdueLeads: number; documentsPending: number };
};

const PERIODS = [
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "180", label: "Last 6 months" },
  { value: "365", label: "Last year" },
];

const STATUS_LABEL = (s: string) =>
  s.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());

/** A bar whose width is relative to the largest value in its group. */
function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="grid grid-cols-[9rem_minmax(0,1fr)_3rem] items-center gap-3 py-1.5">
      <span className="truncate text-[13.5px] text-ink-muted">{label}</span>
      <span className="h-2.5 rounded-full bg-paper">
        <span className="block h-2.5 rounded-full bg-navy" style={{ width: `${pct}%` }} />
      </span>
      <span className="text-right text-[13.5px] tabular-nums text-navy">{value}</span>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h2 className="font-display text-[17px] font-medium text-navy">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default function ReportsPage() {
  const [days, setDays] = useState("90");
  const [data, setData] = useState<Reports | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setError(null);
    adminApi<Reports>(`/reports?days=${days}`)
      .then(setData)
      .catch((err) => setError((err as Error).message));
  }, [days]);

  const maxSource = data ? Math.max(1, ...Object.values(data.leads.bySource)) : 1;
  const maxStatus = data ? Math.max(1, ...Object.values(data.applications.byStatus)) : 1;
  const maxStage = data ? Math.max(1, ...Object.values(data.leads.byStage)) : 1;

  return (
    <>
      <PageHead title="Reports" intro="Where leads come from, how far they get, and who is carrying what.">
        <select value={days} onChange={(e) => setDays(e.target.value)} className={controlClass}>
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </PageHead>

      {error && <ErrorNote>{error}</ErrorNote>}
      {!data && !error && <Loading />}

      {data && (
        <>
          {(data.attention.overdueLeads > 0 || data.attention.documentsPending > 0) && (
            <div className="mt-6 flex flex-wrap gap-3">
              {data.attention.overdueLeads > 0 && (
                <Link
                  href="/admin/enquiries"
                  className="rounded-xl border border-brand/30 bg-red-50 px-4 py-3 text-[14px] text-brand hover:bg-red-100"
                >
                  <span className="font-medium">{data.attention.overdueLeads}</span> lead
                  {data.attention.overdueLeads === 1 ? "" : "s"} past their next action
                </Link>
              )}
              {data.attention.documentsPending > 0 && (
                <Link
                  href="/admin/documents"
                  className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[14px] text-amber-800 hover:bg-amber-100"
                >
                  <span className="font-medium">{data.attention.documentsPending}</span> document
                  {data.attention.documentsPending === 1 ? "" : "s"} waiting to be checked
                </Link>
              )}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-5">
            {[
              { label: "Leads", value: data.leads.total },
              { label: "Won", value: data.leads.won },
              { label: "Lost", value: data.leads.lost },
              { label: "Conversion", value: data.leads.conversion == null ? "—" : `${data.leads.conversion}%` },
              { label: "Applications", value: data.applications.total },
            ].map((t) => (
              <div key={t.label} className="bg-white p-5">
                <div className="font-display text-3xl font-light text-navy">{t.value}</div>
                <div className="mt-1 text-[13px] text-ink-soft">{t.label}</div>
              </div>
            ))}
          </div>

          <p className="mt-2 text-[12.5px] text-ink-soft">
            Conversion is won as a share of the leads that reached a decision, not of every lead — the ones still being
            worked have not failed yet.
          </p>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <Panel title="Funnel">
              {LEAD_STAGES.map((s) => (
                <Bar key={s} label={STAGE_LABELS[s as LeadStage]} value={data.leads.byStage[s] ?? 0} max={maxStage} />
              ))}
            </Panel>

            <Panel title="Where leads come from">
              {Object.keys(data.leads.bySource).length === 0 ? (
                <p className="text-[13.5px] text-ink-soft">Nothing in this period.</p>
              ) : (
                Object.entries(data.leads.bySource)
                  .sort((a, b) => b[1] - a[1])
                  .map(([src, n]) => <Bar key={src} label={src} value={n} max={maxSource} />)
              )}
            </Panel>

            <Panel title="Applications by status">
              {Object.keys(data.applications.byStatus).length === 0 ? (
                <p className="text-[13.5px] text-ink-soft">Nothing in this period.</p>
              ) : (
                Object.entries(data.applications.byStatus)
                  .sort((a, b) => b[1] - a[1])
                  .map(([st, n]) => <Bar key={st} label={STATUS_LABEL(st)} value={n} max={maxStatus} />)
              )}
            </Panel>

            <Panel title="Who is carrying what">
              <table className="w-full text-[13.5px]">
                <thead>
                  <tr className="border-b border-line text-left text-[12px] uppercase tracking-[0.08em] text-ink-soft">
                    <th className="py-2 font-semibold">Counsellor</th>
                    <th className="py-2 text-right font-semibold">Open leads</th>
                    <th className="py-2 text-right font-semibold">Open applications</th>
                  </tr>
                </thead>
                <tbody>
                  {data.workload.map((p) => (
                    <tr key={String(p.id)} className="border-b border-line last:border-0">
                      <td className={`py-2 ${p.id === null ? "text-brand" : "text-navy"}`}>{p.fullName}</td>
                      <td className="py-2 text-right tabular-nums">{p.openLeads}</td>
                      <td className="py-2 text-right tabular-nums">{p.openApplications}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          </div>

          <p className="mt-5 text-[13px] text-ink-soft">
            {data.students.joined} student{data.students.joined === 1 ? "" : "s"} created an account in this period.
          </p>
        </>
      )}
    </>
  );
}
