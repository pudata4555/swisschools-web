"use client";

import { useState } from "react";
import Link from "next/link";
import { apiMe, ApiError } from "@/lib/auth-client";
import { PageHeading } from "@/components/dashboard/DashboardShell";
import { Alert } from "@/components/form";
import { List, ListState, Row, formatDate, useApiData } from "@/components/dashboard/data";

type Item = {
  id: number;
  note?: string | null;
  createdAt: string;
  programme: {
    id: number;
    name: string;
    slug: string;
    level?: string | null;
    duration?: string | null;
    language?: string | null;
    location?: string | null;
    tuitionAmount?: string | number | null;
    tuitionCurrency?: string | null;
    tuitionPeriod?: string | null;
    university?: { id: number; name: string; slug: string; city?: string | null } | null;
  };
};

export default function ShortlistPage() {
  const state = useApiData<{ items: Item[] }>("/shortlist");
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState<string | null>(null);

  async function remove(programmeId: number) {
    setError(null);
    setBusy(programmeId);
    try {
      await apiMe(`/shortlist/${programmeId}`, { method: "DELETE" });
      await state.reload();
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(null);
    }
  }

  async function apply(programmeId: number, name: string) {
    setError(null);
    setApplied(null);
    setBusy(programmeId);
    try {
      const res = await apiMe<{ application?: { reference?: string } }>("/applications", {
        method: "POST",
        body: { programmeId },
      });
      setApplied(
        res?.application?.reference
          ? `Started an application for ${name} — reference ${res.application.reference}.`
          : `Started an application for ${name}.`,
      );
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(null);
    }
  }

  const tuition = (p: Item["programme"]) => {
    const amount = p.tuitionAmount == null ? null : Number(p.tuitionAmount);
    if (amount == null || !Number.isFinite(amount)) return "Tuition on request";
    return `${p.tuitionCurrency ?? "CHF"} ${amount.toLocaleString("en-CH")}${p.tuitionPeriod ? ` ${p.tuitionPeriod}` : ""}`;
  };

  return (
    <>
      <PageHeading
        title="My shortlist"
        intro="The programmes you have saved. Start an application when one is right, or clear it out when it is not."
      />

      {error && (
        <div className="mt-6">
          <Alert kind="error">{error}</Alert>
        </div>
      )}
      {applied && (
        <div className="mt-6">
          <Alert kind="success">
            {applied} <Link href="/dashboard/applications" className="underline">See your applications</Link>
          </Alert>
        </div>
      )}

      <ListState
        state={state}
        isEmpty={(d) => d.items.length === 0}
        empty={{
          title: "Nothing saved yet",
          body: "Save programmes while you browse and they will gather here, so you can compare them and apply when you are ready.",
          action: (
            <Link href="/courses" className="btn-primary">
              Find programmes
            </Link>
          ),
        }}
      >
        {(d) => (
          <List>
            {d.items.map((item) => (
              <Row key={item.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-medium text-navy">
                      <Link href={`/courses/${item.programme.slug}`} className="hover:underline">
                        {item.programme.name}
                      </Link>
                    </h2>
                    <p className="mt-1 text-[14.5px] text-ink-muted">{item.programme.university?.name}</p>
                    <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px] text-ink-soft">
                      {item.programme.level && <span>{item.programme.level}</span>}
                      {item.programme.duration && <span>{item.programme.duration}</span>}
                      {item.programme.language && <span>{item.programme.language}</span>}
                      <span>{tuition(item.programme)}</span>
                    </p>
                    {item.note && <p className="mt-2 text-[14px] italic text-ink-muted">{item.note}</p>}
                    {formatDate(item.createdAt) && (
                      <p className="mt-2 text-[13px] text-ink-soft">Saved {formatDate(item.createdAt)}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => apply(item.programme.id, item.programme.name)}
                      disabled={busy === item.programme.id}
                      className="btn-primary text-[13.5px] disabled:opacity-50"
                    >
                      {busy === item.programme.id ? "Working…" : "Start application"}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(item.programme.id)}
                      disabled={busy === item.programme.id}
                      className="btn-ghost border border-line text-[13.5px] disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </Row>
            ))}
          </List>
        )}
      </ListState>
    </>
  );
}
