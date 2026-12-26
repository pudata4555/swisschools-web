"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { controlClass, Empty, ErrorNote, Loading, PageHead } from "@/components/admin/ui";

type Edit = {
  id: number; entity: "UNIVERSITY" | "PROGRAMME"; entityId: number | null; status: string; note: string | null; createdAt: string;
  university: { id: number; name: string }; submittedBy: { fullName: string; email: string } | null; reviewedBy: { fullName: string } | null;
  proposed: Record<string, unknown>; current: Record<string, unknown> | null;
};

const show = (v: unknown) => {
  if (v == null || v === "") return "—";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s.length > 400 ? `${s.slice(0, 400)}…` : s;
};

export default function ApprovalsPage() {
  const [status, setStatus] = useState("PENDING");
  const [edits, setEdits] = useState<Edit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});

  const load = useCallback(() => {
    setError(null);
    setEdits(null);
    adminApi<{ edits: Edit[] }>(`/approvals?status=${status}`).then((d) => setEdits(d.edits)).catch((e) => setError((e as Error).message));
  }, [status]);
  useEffect(load, [load]);

  async function decide(id: number, decision: "approve" | "reject") {
    try {
      await adminApi(`/approvals/${id}/${decision}`, { method: "POST", body: { note: notes[id] || null } });
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      <PageHead title="Approvals" intro="Changes institutions propose to their university page and programmes. Nothing goes live until you approve it.">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={controlClass} aria-label="Show">
          <option value="PENDING">Waiting</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </PageHead>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!edits ? (!error && <Loading />) : edits.length === 0 ? (
        <Empty>{status === "PENDING" ? "Nothing is waiting for approval." : "None yet."}</Empty>
      ) : (
        <ul className="mt-6 space-y-5">
          {edits.map((e) => (
            <li key={e.id} className="rounded-lg border border-line bg-white p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-navy">
                  {e.university.name}: {e.entity === "UNIVERSITY" ? "university page" : e.entityId ? `programme #${e.entityId}` : "new programme"}
                </p>
                <p className="text-[12.5px] text-ink-muted">
                  {e.submittedBy ? `${e.submittedBy.fullName} (${e.submittedBy.email})` : "Unknown"} · {new Date(e.createdAt).toLocaleString("en-GB")}
                </p>
              </div>
              <table className="mt-4 w-full text-left text-[13.5px]">
                <thead><tr className="text-[12px] text-ink-muted"><th className="w-[22%] py-1.5 pr-3">Field</th><th className="py-1.5 pr-3">Now</th><th className="py-1.5">Proposed</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {Object.keys(e.proposed).map((k) => (
                    <tr key={k} className="align-top">
                      <td className="py-2 pr-3 font-semibold text-navy">{k}</td>
                      <td className="py-2 pr-3 text-ink-muted [overflow-wrap:anywhere]">{show(e.current?.[k])}</td>
                      <td className="py-2 text-ink [overflow-wrap:anywhere]">{show(e.proposed[k])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {e.status === "PENDING" ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <input value={notes[e.id] ?? ""} onChange={(ev) => setNotes((n) => ({ ...n, [e.id]: ev.target.value }))} placeholder="Note to the institution (optional)" className={`${controlClass} min-w-[260px] flex-1`} />
                  <button type="button" onClick={() => decide(e.id, "approve")} className="rounded-md bg-emerald-700 px-4 py-2 text-[14px] font-semibold text-white">Approve and publish</button>
                  <button type="button" onClick={() => decide(e.id, "reject")} className="rounded-md border border-line px-4 py-2 text-[14px] text-brand">Reject</button>
                </div>
              ) : (
                <p className="mt-3 text-[13px] text-ink-muted">{e.status === "APPROVED" ? "Approved" : "Rejected"}{e.reviewedBy ? ` by ${e.reviewedBy.fullName}` : ""}{e.note ? `: ${e.note}` : ""}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
