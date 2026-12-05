"use client";

import { humanise } from "@/lib/admin-api";

/** Dense work-surface table. */
export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-navy">
            {head.map((h) => (
              <th key={h} className="py-2.5 pr-5 text-[12px] font-semibold text-navy last:pr-0">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Cell({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`py-3 pr-5 align-top text-[14px] text-ink last:pr-0 ${className}`}>{children}</td>;
}

const TONES: Record<string, string> = {
  neutral: "bg-paper text-ink-muted ring-line",
  live: "bg-navy/[0.07] text-navy ring-navy/20",
  good: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  warn: "bg-amber-50 text-amber-800 ring-amber-200",
  bad: "bg-brand/[0.07] text-brand-700 ring-brand/25",
};

const STATUS_TONE: Record<string, keyof typeof TONES> = {
  DRAFT: "neutral",
  SUBMITTED: "live",
  UNDER_REVIEW: "live",
  DOCUMENTS_REQUESTED: "warn",
  OFFER_RECEIVED: "good",
  OFFER_ACCEPTED: "good",
  ENROLLED: "good",
  APPROVED: "good",
  RESOLVED: "good",
  CLOSED: "neutral",
  REJECTED: "bad",
  WITHDRAWN: "neutral",
  VISA_APPLIED: "live",
  PENDING: "warn",
  OPEN: "warn",
  IN_PROGRESS: "live",
};

export function StatusTag({ value }: { value: string }) {
  const tone = TONES[STATUS_TONE[value] ?? "neutral"];
  return (
    <span className={`inline-block whitespace-nowrap rounded-sm px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${tone}`}>
      {humanise(value)}
    </span>
  );
}

export function PageHead({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy">{title}</h1>
        {intro && <p className="mt-1.5 max-w-xl text-[14px] text-ink-muted">{intro}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="mt-8 rounded-md border border-dashed border-line px-5 py-10 text-center text-[14px] text-ink-muted">{children}</p>;
}

export function Loading() {
  return <p className="mt-8 text-[14px] text-ink-muted">Loading…</p>;
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-6 rounded-md border border-brand/30 bg-brand/[0.06] px-3.5 py-3 text-[14px] text-brand-700">
      {children}
    </p>
  );
}

export function Pager({
  meta,
  onPage,
}: {
  meta: { total: number; page: number; perPage: number };
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(meta.total / meta.perPage));
  if (pages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-[13px] text-ink-muted">
      <span>
        Page {meta.page} of {pages} · {meta.total} in total
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPage(meta.page - 1)}
          disabled={meta.page <= 1}
          className="rounded-md border border-line px-3 py-1.5 font-medium text-navy disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => onPage(meta.page + 1)}
          disabled={meta.page >= pages}
          className="rounded-md border border-line px-3 py-1.5 font-medium text-navy disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export const controlClass =
  "rounded-md border border-line bg-white px-3 py-2 text-[14px] text-ink outline-none focus:border-brand";
