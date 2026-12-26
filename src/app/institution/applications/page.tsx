"use client";

import { useCallback, useEffect, useState } from "react";
import DocLink from "@/components/DocLink";
import { kindLabel } from "@/lib/documents";
import { portalApi } from "@/components/PortalShell";
import { Cell, controlClass, Empty, ErrorNote, Loading, PageHead, Pager, StatusTag, Table } from "@/components/admin/ui";

type A = { id: number; reference: string; status: string; intake: string | null; updatedAt: string; student: { fullName: string; email: string; country: string | null }; programme: { name: string; level: string } };
type Detail = A & { student: { fullName: string; email: string; phone: string | null; country: string | null }; documents: { id: number; kind: string; originalName: string; status: string }[]; events: { id: number; message: string; createdAt: string; actor: { fullName: string } | null }[] };

const DECISIONS = [
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "DOCUMENTS_REQUESTED", label: "Documents requested" },
  { value: "OFFER_RECEIVED", label: "Offer made" },
  { value: "REJECTED", label: "Rejected" },
];

export default function InstitutionApplications() {
  const [items, setItems] = useState<A[] | null>(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, perPage: 25 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Detail | null>(null);
  const [decision, setDecision] = useState("UNDER_REVIEW");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    portalApi<{ items: A[]; meta: typeof meta }>("institution", `/applications?page=${page}${status ? `&status=${status}` : ""}`)
      .then((d) => { setItems(d.items); setMeta(d.meta); })
      .catch((e) => setError((e as Error).message));
  }, [page, status]);
  useEffect(load, [load]);

  async function show(id: number) {
    setError(null);
    try {
      const d = await portalApi<{ application: Detail }>("institution", `/applications/${id}`);
      setOpen(d.application);
      setDecision(DECISIONS.find((x) => x.value === d.application.status) ? d.application.status : "UNDER_REVIEW");
      setMessage("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function decide() {
    if (!open) return;
    setBusy(true);
    setError(null);
    try {
      await portalApi("institution", `/applications/${open.id}`, { method: "PATCH", body: { status: decision, message } });
      await show(open.id);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHead title="Applications" intro="Applications SwisSchools has submitted to your programmes. Record your decision; the student and their counsellor are told by email.">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={controlClass} aria-label="Status">
          <option value="">All</option>
          <option value="SUBMITTED">New</option>
          {DECISIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          <option value="OFFER_ACCEPTED">Offer accepted</option>
          <option value="ENROLLED">Enrolled</option>
        </select>
      </PageHead>
      {error && <ErrorNote>{error}</ErrorNote>}

      {open && (
        <section className="mt-6 rounded-lg border border-line bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-navy">{open.student.fullName} · {open.programme.name}</h2>
            <button type="button" onClick={() => setOpen(null)} className="text-[13px] text-ink-muted hover:text-navy">Close</button>
          </div>
          <p className="mt-1 text-[13px] text-ink-muted">{[open.reference, open.student.email, open.student.phone, open.student.country, open.intake].filter(Boolean).join(" · ")}</p>
          <div className="mt-3"><StatusTag value={open.status} /></div>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div>
              <p className="text-[13px] font-semibold text-navy">Documents</p>
              {open.documents.length === 0 ? <p className="mt-1 text-[13px] text-ink-muted">None attached yet.</p> : (
                <ul className="mt-1 space-y-1 text-[13.5px]">{open.documents.map((d) => <li key={d.id}>{kindLabel(d.kind)}: <DocLink id={d.id} name={d.originalName} /> <StatusTag value={d.status} /></li>)}</ul>
              )}
              <p className="mt-2 text-[12px] text-ink-muted">Ask SwisSchools for copies of any document you need to see.</p>
              <p className="mt-4 text-[13px] font-semibold text-navy">History</p>
              <ul className="mt-1 space-y-1 text-[13px] text-ink-muted">{open.events.map((e) => <li key={e.id}>{new Date(e.createdAt).toLocaleDateString("en-GB")}: {e.message}</li>)}</ul>
            </div>
            <div>
              <p className="text-[13px] font-semibold text-navy">Record a decision</p>
              <select value={decision} onChange={(e) => setDecision(e.target.value)} className={`${controlClass} mt-2 w-full`} aria-label="Decision">
                {DECISIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} placeholder="Message for the student (optional): conditions, documents needed…" className={`${controlClass} mt-2 w-full`} />
              <button type="button" onClick={decide} disabled={busy} className="mt-2 rounded-md bg-brand px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save decision"}</button>
            </div>
          </div>
        </section>
      )}

      {!items ? (!error && <Loading />) : items.length === 0 ? <Empty>No applications yet.</Empty> : (
        <>
          <Table head={["Reference", "Applicant", "Programme", "Intake", "Status", ""]}>
            {items.map((a) => (
              <tr key={a.id}>
                <Cell className="font-mono text-[13px]">{a.reference}</Cell>
                <Cell><p className="font-semibold text-navy">{a.student.fullName}</p><p className="text-[12.5px] text-ink-muted">{a.student.country || ""}</p></Cell>
                <Cell>{a.programme.name}<p className="text-[12.5px] text-ink-muted">{a.programme.level}</p></Cell>
                <Cell>{a.intake || "—"}</Cell>
                <Cell><StatusTag value={a.status} /></Cell>
                <Cell className="text-right"><button type="button" onClick={() => show(a.id)} className="text-[13px] font-semibold text-navy hover:text-brand">Open</button></Cell>
              </tr>
            ))}
          </Table>
          <Pager meta={meta} onPage={setPage} />
        </>
      )}
    </div>
  );
}
