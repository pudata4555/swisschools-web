"use client";

import { useCallback, useEffect, useState } from "react";
import { apiMe, ApiError } from "@/lib/auth-client";
import { EmptyState } from "@/components/dashboard/DashboardShell";

/**
 * Loading a student's own records.
 *
 * Every dashboard page follows the same shape: fetch, show a skeleton while it
 * loads, show the error if it fails, and show an empty state only once we know
 * there is genuinely nothing — not before the request has returned. The pages
 * used to render the empty state unconditionally, which told students with
 * live applications that they had none.
 */
export function useApiData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await apiMe<T>(path));
    } catch (err) {
      setError((err as ApiError).message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, error, loading, reload: load, setData };
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="mt-8 space-y-3" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-20 animate-pulse rounded-xl bg-paper" />
      ))}
    </div>
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mt-8 rounded-xl border border-line bg-paper p-6">
      <h2 className="font-display text-lg font-medium text-navy">We could not load this</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{message}</p>
      <button type="button" onClick={onRetry} className="btn-outline mt-4">
        Try again
      </button>
    </div>
  );
}

/**
 * The three states every list page shares, so a page body only has to describe
 * the list itself.
 */
export function ListState<T>({
  state,
  isEmpty,
  empty,
  children,
  rows,
}: {
  state: { data: T | null; error: string | null; loading: boolean; reload: () => void };
  isEmpty: (data: T) => boolean;
  empty: { title: string; body: string; action?: React.ReactNode };
  children: (data: T) => React.ReactNode;
  rows?: number;
}) {
  if (state.loading && !state.data) return <Skeleton rows={rows} />;
  if (state.error) return <LoadError message={state.error} onRetry={state.reload} />;
  if (!state.data) return null;
  if (isEmpty(state.data)) return <EmptyState {...empty} />;
  return <>{children(state.data)}</>;
}

// ------------------------------------------------------------------ display

const TONES: Record<string, string> = {
  neutral: "bg-paper text-ink-muted",
  live: "bg-navy/10 text-navy",
  good: "bg-emerald-50 text-emerald-700",
  warn: "bg-amber-50 text-amber-700",
  bad: "bg-red-50 text-brand",
};

/** How each status reads to a student, and how urgent it looks. */
const STATUS: Record<string, { label: string; tone: keyof typeof TONES }> = {
  // ApplicationStatus
  DRAFT: { label: "Draft", tone: "neutral" },
  SUBMITTED: { label: "Submitted", tone: "live" },
  UNDER_REVIEW: { label: "Under review", tone: "live" },
  DOCUMENTS_REQUESTED: { label: "Documents needed", tone: "warn" },
  OFFER_RECEIVED: { label: "Offer received", tone: "good" },
  OFFER_ACCEPTED: { label: "Offer accepted", tone: "good" },
  REJECTED: { label: "Not successful", tone: "bad" },
  VISA_APPLIED: { label: "Visa applied", tone: "live" },
  ENROLLED: { label: "Enrolled", tone: "good" },
  WITHDRAWN: { label: "Withdrawn", tone: "neutral" },
  // DocumentStatus
  PENDING: { label: "Awaiting review", tone: "warn" },
  APPROVED: { label: "Approved", tone: "good" },
  // ServiceStatus
  OPEN: { label: "Open", tone: "live" },
  IN_PROGRESS: { label: "In progress", tone: "live" },
  RESOLVED: { label: "Resolved", tone: "good" },
  CLOSED: { label: "Closed", tone: "neutral" },
};

export function StatusPill({ status }: { status?: string | null }) {
  if (!status) return null;
  const known = STATUS[status];
  const label = known?.label ?? status.replace(/_/g, " ").toLowerCase();
  const tone = TONES[known?.tone ?? "neutral"];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-medium capitalize ${tone}`}>
      {label}
    </span>
  );
}

export function formatDate(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatSize(bytes?: number | null) {
  if (!bytes || bytes < 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Row({ children }: { children: React.ReactNode }) {
  return <li className="border-t border-line py-5 first:border-t-0 first:pt-0">{children}</li>;
}

export function List({ children }: { children: React.ReactNode }) {
  return <ul className="mt-8">{children}</ul>;
}
