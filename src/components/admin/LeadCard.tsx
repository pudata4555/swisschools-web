"use client";

import { useState } from "react";
import {
  adminApi,
  formatDate,
  LEAD_STAGES,
  STAGE_LABELS,
  type Enquiry,
  type LeadEvent,
  type LeadStage,
  type Person,
} from "@/lib/admin-api";
import { controlClass } from "@/components/admin/ui";
import Conversation from "@/components/admin/Conversation";

const TONE: Record<LeadStage, string> = {
  NEW: "bg-amber-50 text-amber-700",
  CONTACTED: "bg-navy/10 text-navy",
  QUALIFIED: "bg-navy/10 text-navy",
  COUNSELLING: "bg-navy/10 text-navy",
  APPLYING: "bg-navy/10 text-navy",
  WON: "bg-emerald-50 text-emerald-700",
  LOST: "bg-paper text-ink-soft",
};

/** How overdue the next action is, which is what decides the order of work. */
function dueState(when: string | null) {
  if (!when) return null;
  const d = new Date(when);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(d);
  day.setHours(0, 0, 0, 0);
  const days = Math.round((day.getTime() - today.getTime()) / 86400000);
  if (days < 0) return { label: `Overdue ${Math.abs(days)}d`, tone: "text-brand font-medium" };
  if (days === 0) return { label: "Due today", tone: "text-amber-700 font-medium" };
  return { label: `Due ${formatDate(when)}`, tone: "text-ink-soft" };
}

export default function LeadCard({
  lead,
  staff,
  branches = [],
  onChanged,
}: {
  lead: Enquiry;
  staff: Person[];
  /** Given to admins only: they can move a lead between branches. */
  branches?: { id: number; name: string }[];
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<LeadEvent[] | null>(null);
  const [note, setNote] = useState("");
  const [nextAction, setNextAction] = useState(lead.nextAction ?? "");
  const [nextActionAt, setNextActionAt] = useState(lead.nextActionAt ? lead.nextActionAt.slice(0, 10) : "");
  const [lostReason, setLostReason] = useState(lead.lostReason ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const due = dueState(lead.nextActionAt);

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      await adminApi(`/enquiries/${lead.id}`, { method: "PATCH", body });
      onChanged();
      if (open) await loadEvents();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function loadEvents() {
    try {
      const d = await adminApi<{ lead: Enquiry & { events: LeadEvent[] } }>(`/enquiries/${lead.id}`);
      setEvents(d.lead.events ?? []);
    } catch {
      setEvents([]);
    }
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && events === null) void loadEvents();
  }

  return (
    <div className="rounded-xl border border-line bg-white">
      <div className="flex flex-wrap items-start gap-4 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${TONE[lead.stage]}`}>
              {STAGE_LABELS[lead.stage]}
            </span>
            <span className="font-medium text-navy">{lead.name}</span>
            {due && <span className={`text-[12.5px] ${due.tone}`}>{due.label}</span>}
          </div>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[13px] text-ink-soft">
            <a href={`mailto:${lead.email}`} className="hover:text-navy hover:underline">{lead.email}</a>
            {lead.phone && (
              <a href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`} className="hover:text-navy hover:underline">
                {lead.phone}
              </a>
            )}
            {(lead.city || lead.country) && <span>{[lead.city, lead.country].filter(Boolean).join(", ")}</span>}
            <span className={lead.branch ? "text-navy" : ""}>{lead.branch ? lead.branch.name : "No branch"}</span>
            <span>via {lead.source}</span>
            <span>{formatDate(lead.createdAt)}</span>
          </p>
          {lead.nextAction && (
            <p className="mt-1.5 text-[13.5px] text-ink-muted">
              <span className="text-ink-soft">Next:</span> {lead.nextAction}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <select
            value={lead.stage}
            disabled={busy}
            onChange={(e) => patch({ stage: e.target.value })}
            className={`${controlClass} text-[13px]`}
            aria-label="Stage"
          >
            {LEAD_STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>
          <select
            value={lead.owner?.id ?? ""}
            disabled={busy}
            onChange={(e) => patch({ ownerId: e.target.value === "" ? null : e.target.value })}
            className={`${controlClass} text-[13px]`}
            aria-label="Owner"
          >
            <option value="">Unassigned</option>
            {staff.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.fullName}
              </option>
            ))}
          </select>
          {branches.length > 0 && (
            <select
              value={lead.branch?.id ?? ""}
              disabled={busy}
              onChange={(e) => patch({ branchId: e.target.value === "" ? null : e.target.value })}
              className={`${controlClass} text-[13px]`}
              aria-label="Branch"
            >
              <option value="">No branch</option>
              {branches.map((b) => (
                <option key={b.id} value={String(b.id)}>{b.name}</option>
              ))}
            </select>
          )}
          <button type="button" onClick={toggle} className="btn-ghost border border-line text-[13px]">
            {open ? "Close" : "Open"}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-paper p-4">
          {lead.message && (
            <p className="measure rounded-lg bg-white p-3 text-[14px] leading-relaxed text-ink">{lead.message}</p>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_auto]">
            <input
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              placeholder="What happens next — call back, send shortlist…"
              className={controlClass}
            />
            <input
              type="date"
              value={nextActionAt}
              onChange={(e) => setNextActionAt(e.target.value)}
              className={controlClass}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => patch({ nextAction, nextActionAt: nextActionAt || null })}
              className="btn-outline text-[13.5px] disabled:opacity-50"
            >
              Set next action
            </button>
          </div>

          {lead.stage === "LOST" && (
            <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <input
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="Why was it lost? Budget, timing, went elsewhere…"
                className={controlClass}
              />
              <button type="button" disabled={busy} onClick={() => patch({ lostReason })} className="btn-outline text-[13.5px]">
                Save reason
              </button>
            </div>
          )}

          <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note — what was said, what they want"
              className={controlClass}
            />
            <button
              type="button"
              disabled={busy || !note.trim()}
              onClick={() => patch({ note }).then(() => setNote(""))}
              className="btn-outline text-[13.5px] disabled:opacity-50"
            >
              Add note
            </button>
          </div>

          {error && <p className="mt-3 text-[13.5px] text-brand">{error}</p>}

          <div className="mt-6 border-t border-line pt-5">
            <Conversation enquiryId={lead.id} />
          </div>

          <div className="mt-6 border-t border-line pt-5">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-soft">History</h3>
            {events === null && <p className="mt-2 text-[13.5px] text-ink-soft">Loading…</p>}
            {events && events.length === 0 && (
              <p className="mt-2 text-[13.5px] text-ink-soft">Nothing recorded yet.</p>
            )}
            {events && events.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {events.map((ev) => (
                  <li key={ev.id} className="text-[13.5px] text-ink-muted">
                    <span className="text-ink-soft">{formatDate(ev.createdAt)}</span>{" "}
                    <span className="font-medium text-navy">{ev.kind}</span>
                    {ev.detail ? ` — ${ev.detail}` : ""}
                    {ev.actor ? <span className="text-ink-soft"> ({ev.actor.fullName})</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
