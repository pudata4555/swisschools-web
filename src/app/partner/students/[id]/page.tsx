"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { portalApi } from "@/components/PortalShell";
import { Cell, controlClass, ErrorNote, Loading, PageHead, StatusTag, Table } from "@/components/admin/ui";
import DocumentUpload from "@/components/DocumentUpload";
import { kindLabel, openDocument, removeDocument } from "@/lib/documents";

type App = { id: number; reference: string; status: string; intake: string | null; updatedAt: string; programme: { name: string; level: string; university: { name: string } } };
type Student = { id: number; fullName: string; email: string; phone: string | null; applications: App[]; documents: Doc[] };
type Doc = { id: number; kind: string; originalName: string; status: string; reviewNote: string | null; applicationId: number | null; createdAt: string; uploadedBy: { fullName: string; role: string } | null };
type Prog = { id: number; name: string; level: string; university: { name: string } };

export default function PartnerStudent({ params }: { params: { id: string } }) {
  const [s, setS] = useState<Student | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Prog[]>([]);
  const [pick, setPick] = useState<Prog | null>(null);
  const [intake, setIntake] = useState("Autumn 2027");
  const [busy, setBusy] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);

  const load = useCallback(() => {
    portalApi<{ student: Student }>("partner", `/students/${params.id}`).then((d) => setS(d.student)).catch((e) => setError((e as Error).message));
  }, [params.id]);
  useEffect(load, [load]);

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(() => {
      portalApi<{ items: Prog[] }>("partner", `/programmes?q=${encodeURIComponent(q.trim())}`).then((d) => setResults(d.items)).catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  async function apply() {
    if (!pick || !s) return;
    setBusy(true);
    setApplyError(null);
    try {
      await portalApi("partner", "/applications", { method: "POST", body: { studentId: s.id, programmeId: pick.id, intake } });
      setPick(null);
      setQ("");
      load();
    } catch (e) {
      setApplyError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function open(id: number) {
    setDocError(null);
    try { await openDocument(id); } catch (e) { setDocError((e as Error).message); }
  }
  async function remove(d: Doc) {
    if (!window.confirm(`Remove ${d.originalName}? This cannot be undone.`)) return;
    setDocError(null);
    try { await removeDocument(d.id); load(); } catch (e) { setDocError((e as Error).message); }
  }

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!s) return <Loading />;
  return (
    <div>
      <p className="text-[13px]"><Link href="/partner/students" className="text-ink-muted hover:text-navy">My students</Link></p>
      <PageHead title={s.fullName} intro={[s.email, s.phone].filter(Boolean).join(" · ")} />

      <section className="mt-6 rounded-lg border border-line bg-white p-5">
        <h2 className="text-[16px] font-semibold text-navy">Apply for a programme</h2>
        <p className="mt-1 text-[13px] text-ink-muted">Search by programme or university. SwisSchools reviews the application and submits it to the university.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_180px]">
          <input value={q} onChange={(e) => { setQ(e.target.value); setPick(null); }} placeholder="e.g. Data Science, ETH" className={controlClass} aria-label="Search programmes" />
          <input value={intake} onChange={(e) => setIntake(e.target.value)} className={controlClass} aria-label="Intake" />
        </div>
        {results.length > 0 && !pick && (
          <ul className="mt-2 max-h-64 overflow-auto rounded-md border border-line">
            {results.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setPick(r)} className="block w-full px-3 py-2 text-left text-[14px] hover:bg-paper">
                  <span className="font-semibold text-navy">{r.name}</span> <span className="text-ink-muted">· {r.level} · {r.university.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {pick && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <p className="text-[14px]"><span className="font-semibold text-navy">{pick.name}</span>, {pick.university.name}</p>
            <button type="button" onClick={apply} disabled={busy} className="rounded-md bg-brand px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">{busy ? "Submitting…" : "Submit application"}</button>
          </div>
        )}
        {applyError && <ErrorNote>{applyError}</ErrorNote>}
      </section>

      <h2 className="mt-10 text-[16px] font-semibold text-navy">Applications</h2>
      {s.applications.length === 0 ? <p className="mt-3 text-[14px] text-ink-muted">None yet.</p> : (
        <Table head={["Reference", "Programme", "Intake", "Status", "Updated"]}>
          {s.applications.map((a) => (
            <tr key={a.id}>
              <Cell className="font-mono text-[13px]">{a.reference}</Cell>
              <Cell>{a.programme.name}<p className="text-[12.5px] text-ink-muted">{a.programme.university.name}</p></Cell>
              <Cell>{a.intake || "—"}</Cell>
              <Cell><StatusTag value={a.status} /></Cell>
              <Cell className="text-ink-muted">{new Date(a.updatedAt).toLocaleDateString("en-GB")}</Cell>
            </tr>
          ))}
        </Table>
      )}

      <h2 className="mt-10 text-[16px] font-semibold text-navy">Documents</h2>
      <p className="mt-1 text-[13px] text-ink-muted">Upload documents for this student, or let them upload from their own dashboard. SwisSchools checks each one; a document can be removed until it is approved.</p>
      <div className="mt-4">
        <DocumentUpload
          path={`/api/partner/students/${s.id}/documents`}
          applications={s.applications.map((a) => ({ id: a.id, reference: a.reference, label: a.programme.name }))}
          onDone={load}
          note="PDF, Word, JPG or PNG, up to 10 MB. Leave “For” on all applications for passport, transcripts and test scores."
        />
      </div>
      {docError && <ErrorNote>{docError}</ErrorNote>}
      {s.documents.length === 0 ? <p className="mt-4 text-[14px] text-ink-muted">None uploaded yet.</p> : (
        <Table head={["Document", "File", "For", "Sent by", "Status", ""]}>
          {s.documents.map((d) => {
            const app = s.applications.find((a) => a.id === d.applicationId);
            return (
              <tr key={d.id}>
                <Cell>{kindLabel(d.kind)}</Cell>
                <Cell>
                  <button type="button" onClick={() => open(d.id)} className="text-left font-semibold text-navy hover:text-brand">{d.originalName}</button>
                  {d.reviewNote && <p className="text-[12.5px] text-ink-muted">Note: {d.reviewNote}</p>}
                </Cell>
                <Cell className="text-ink-muted">{app ? app.reference : "All"}</Cell>
                <Cell className="text-ink-muted">{d.uploadedBy ? d.uploadedBy.fullName : "Student"}<p className="text-[12px]">{new Date(d.createdAt).toLocaleDateString("en-GB")}</p></Cell>
                <Cell><StatusTag value={d.status} /></Cell>
                <Cell>{d.status !== "APPROVED" && <button type="button" onClick={() => remove(d)} className="text-[13px] text-ink-muted underline hover:text-brand">Remove</button>}</Cell>
              </tr>
            );
          })}
        </Table>
      )}
    </div>
  );
}
