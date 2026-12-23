"use client";

import { useState } from "react";
import { apiMe, ApiError } from "@/lib/auth-client";
import { PageHeading } from "@/components/dashboard/DashboardShell";
import { Alert } from "@/components/form";
import { List, ListState, Row, formatDate, useApiData } from "@/components/dashboard/data";

type Task = {
  id: number;
  title: string;
  detail?: string | null;
  dueDate?: string | null;
  done: boolean;
  completedAt?: string | null;
};

/** Overdue and due-today are what a student needs to see first. */
function due(task: Task): { label: string; tone: string } | null {
  if (task.done || !task.dueDate) return null;
  const d = new Date(task.dueDate);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(d);
  day.setHours(0, 0, 0, 0);
  const days = Math.round((day.getTime() - today.getTime()) / 86400000);
  if (days < 0) return { label: `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"}`, tone: "text-brand" };
  if (days === 0) return { label: "Due today", tone: "text-amber-700" };
  if (days <= 7) return { label: `Due in ${days} day${days === 1 ? "" : "s"}`, tone: "text-amber-700" };
  return { label: `Due ${formatDate(task.dueDate)}`, tone: "text-ink-soft" };
}

export default function TasksPage() {
  const state = useApiData<{ tasks: Task[] }>("/tasks");
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function markDone(id: number) {
    setError(null);
    setBusy(id);
    try {
      await apiMe(`/tasks/${id}/done`, { method: "POST" });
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
        title="Tasks and follow-ups"
        intro="What your counsellor needs from you, and by when. Tick things off as you go."
      />

      {error && (
        <div className="mt-6">
          <Alert kind="error">{error}</Alert>
        </div>
      )}

      <ListState
        state={state}
        isEmpty={(d) => d.tasks.length === 0}
        empty={{
          title: "Nothing to do right now",
          body: "When your counsellor needs a document, a test score or a decision from you, it will appear here with a date.",
        }}
      >
        {(d) => {
          const open = d.tasks.filter((t) => !t.done);
          const done = d.tasks.filter((t) => t.done);
          return (
            <>
              {open.length > 0 && (
                <List>
                  {open.map((t) => {
                    const when = due(t);
                    return (
                      <Row key={t.id}>
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0">
                            <h2 className="font-display text-[17px] font-medium text-navy">{t.title}</h2>
                            {t.detail && <p className="measure mt-1 text-[14.5px] leading-relaxed text-ink-muted">{t.detail}</p>}
                            {when && <p className={`mt-2 text-[13.5px] font-medium ${when.tone}`}>{when.label}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={() => markDone(t.id)}
                            disabled={busy === t.id}
                            className="btn-outline shrink-0 text-[13.5px] disabled:opacity-50"
                          >
                            {busy === t.id ? "Saving…" : "Mark done"}
                          </button>
                        </div>
                      </Row>
                    );
                  })}
                </List>
              )}

              {done.length > 0 && (
                <section className="mt-12 border-t border-line pt-8">
                  <h2 className="font-display text-lg font-light italic text-navy">Completed</h2>
                  <ul className="mt-4 space-y-2">
                    {done.map((t) => (
                      <li key={t.id} className="flex flex-wrap items-baseline gap-x-3 text-[14.5px] text-ink-soft">
                        <span className="text-emerald-700" aria-hidden="true">✓</span>
                        <span className="line-through">{t.title}</span>
                        {formatDate(t.completedAt) && <span className="text-[13px]">{formatDate(t.completedAt)}</span>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          );
        }}
      </ListState>
    </>
  );
}
