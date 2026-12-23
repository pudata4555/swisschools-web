"use client";

import { useState } from "react";
import Link from "next/link";
import { apiMe, ApiError } from "@/lib/auth-client";
import { PageHeading } from "@/components/dashboard/DashboardShell";
import { Alert } from "@/components/form";
import { List, ListState, Row, StatusPill, formatDate, useApiData } from "@/components/dashboard/data";

type Programme = {
  id: number;
  name: string;
  slug: string;
  level?: string | null;
  duration?: string | null;
  location?: string | null;
  university?: { name: string; slug: string } | null;
};

type Application = {
  id: number;
  reference: string;
  status: string;
  intake?: string | null;
  submittedAt?: string | null;
  updatedAt: string;
  programme: Programme;
  counsellor?: { id: number; fullName: string } | null;
};

/** Withdrawing only makes sense before a decision has been acted on. */
const CAN_WITHDRAW = ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "DOCUMENTS_REQUESTED", "OFFER_RECEIVED"];

export default function ApplicationsPage() {
  const state = useApiData<{ items: Application[] }>("/applications?perPage=50");
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function withdraw(id: number, reference: string) {
    if (!window.confirm(`Withdraw application ${reference}? Your counsellor will be notified.`)) return;
    setError(null);
    setBusy(id);
    try {
      await apiMe(`/applications/${id}/withdraw`, { method: "POST" });
      await state.reload();
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeading
        title="My applications"
        intro="Every university application you start with SwisSchools, with its status and what is needed next."
      />

      {error && (
        <div className="mt-6">
          <Alert kind="error">{error}</Alert>
        </div>
      )}

      <ListState
        state={state}
        isEmpty={(d) => d.items.length === 0}
        empty={{
          title: "No applications yet",
          body: "Once you apply to a Swiss university through SwisSchools, each application and its status will appear here.",
          action: (
            <Link href="/courses" className="btn-primary">
              Find programmes
            </Link>
          ),
        }}
      >
        {(d) => (
          <List>
            {d.items.map((a) => (
              <Row key={a.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusPill status={a.status} />
                      <span className="font-mono text-[12.5px] text-ink-soft">{a.reference}</span>
                    </div>
                    <h2 className="mt-2 font-display text-lg font-medium text-navy">
                      <Link href={`/courses/${a.programme.slug}`} className="hover:underline">
                        {a.programme.name}
                      </Link>
                    </h2>
                    <p className="mt-1 text-[14.5px] text-ink-muted">
                      {a.programme.university?.name}
                      {a.programme.location ? ` · ${a.programme.location}` : ""}
                    </p>
                    <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13.5px] text-ink-soft">
                      {a.intake && (
                        <div className="flex gap-1.5">
                          <dt>Intake:</dt>
                          <dd className="text-ink-muted">{a.intake}</dd>
                        </div>
                      )}
                      {a.counsellor && (
                        <div className="flex gap-1.5">
                          <dt>Counsellor:</dt>
                          <dd className="text-ink-muted">{a.counsellor.fullName}</dd>
                        </div>
                      )}
                      {formatDate(a.submittedAt) && (
                        <div className="flex gap-1.5">
                          <dt>Submitted:</dt>
                          <dd className="text-ink-muted">{formatDate(a.submittedAt)}</dd>
                        </div>
                      )}
                      {formatDate(a.updatedAt) && (
                        <div className="flex gap-1.5">
                          <dt>Updated:</dt>
                          <dd className="text-ink-muted">{formatDate(a.updatedAt)}</dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  {CAN_WITHDRAW.includes(a.status) && (
                    <button
                      type="button"
                      onClick={() => withdraw(a.id, a.reference)}
                      disabled={busy === a.id}
                      className="btn-outline shrink-0 text-[13.5px] disabled:opacity-50"
                    >
                      {busy === a.id ? "Withdrawing…" : "Withdraw"}
                    </button>
                  )}
                </div>
              </Row>
            ))}
          </List>
        )}
      </ListState>
    </>
  );
}
