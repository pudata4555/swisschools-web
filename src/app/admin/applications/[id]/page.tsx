"use client";

import { useCallback, useEffect, useState } from "react";
import DocLink from "@/components/DocLink";
import Link from "next/link";
import { useParams } from "next/navigation";
import { adminApi, formatDate, humanise, APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/admin-api";
import { Cell, controlClass, Empty, ErrorNote, Loading, PageHead, StatusTag, Table } from "@/components/admin/ui";

type Detail = {
  id: number;
  reference: string;
  status: ApplicationStatus;
  intake: string | null;
  notes: string | null;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  counsellorId: number | null;
  student: { id: number; fullName: string; email: string; phone: string | null; country: string | null };
  programme: { id: number; name: string; level: string; duration: string | null; language: string | null; university: { id: number; name: string; city: string | null } };
  counsellor: { id: number; fullName: string; email: string } | null;
  documents: { id: number; kind: string; originalName: string; status: string; createdAt: string }[];
  events: { id: number; message: string; fromStatus: string | null; toStatus: string | null; createdAt: string; actor: { id: number; fullName: string } | null }[];
};

type Staff = { id: number; fullName: string; role: string; active: boolean };

export default function ApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [app, setApp] = useState<Detail | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [status, setStatus] = useState<ApplicationStatus | "">("");
  const [statusMessage, setStatusMessage] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    adminApi<{ application: Detail }>(`/applications/${id}`)
      .then((d) => {
        setApp(d.application);
        setStatus(d.application.status);
      })
      .catch((err) => setError((err as Error).message));
  }, [id]);

  useEffect(load, [load]);

  useEffect(() => {
    // Counsellors cannot list staff; the assign control is hidden for them.
    adminApi<{ staff: Staff[] }>("/staff")
      .then((d) => setStaff(d.staff.filter((s) => s.active)))
      .catch(() => setStaff([]));
  }, []);

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    setActionError(null);
    try {
      await adminApi(`/applications/${id}`, { method: "PATCH", body });
      load();
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy(true);
    setActionError(null);
    try {
      await adminApi(`/applications/${id}/notes`, { method: "POST", body: { message: note.trim() } });
      setNote("");
      load();
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!app) return <Loading />;

  return (
    <>
      <PageHead title={app.reference} intro={`${app.programme.name} · ${app.programme.university.name}`}>
        <Link href="/admin/applications" className="btn-ghost px-4 py-2 text-sm">Back to applications</Link>
      </PageHead>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <dl className="facts max-w-xl">
            <div><dt>Student</dt><dd>
              <Link href={`/admin/students/${app.student.id}`} className="text-navy underline decoration-brand decoration-2 underline-offset-4">
                {app.student.fullName}
              </Link>
            </dd></div>
            <div><dt>Email</dt><dd>{app.student.email}</dd></div>
            <div><dt>Phone</dt><dd>{app.student.phone || "—"}</dd></div>
            <div><dt>Country</dt><dd>{app.student.country || "—"}</dd></div>
            <div><dt>Level</dt><dd>{app.programme.level}</dd></div>
            <div><dt>Intake</dt><dd>{app.intake || "—"}</dd></div>
            <div><dt>Submitted</dt><dd>{formatDate(app.submittedAt)}</dd></div>
            <div><dt>Counsellor</dt><dd>{app.counsellor?.fullName || "Unassigned"}</dd></div>
          </dl>

          {app.notes && (
            <section className="mt-10">
              <h2 className="font-display text-lg font-bold text-navy">Student&rsquo;s note</h2>
              <p className="measure mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink">{app.notes}</p>
            </section>
          )}

          <section className="mt-10">
            <h2 className="font-display text-lg font-bold text-navy">Documents</h2>
            {app.documents.length === 0 ? (
              <Empty>No documents attached to this application.</Empty>
            ) : (
              <Table head={["File", "Kind", "Status", "Uploaded"]}>
                {app.documents.map((d) => (
                  <tr key={d.id}>
                    <Cell><DocLink id={d.id} name={d.originalName} /></Cell>
                    <Cell className="text-ink-muted">{d.kind}</Cell>
                    <Cell><StatusTag value={d.status} /></Cell>
                    <Cell className="whitespace-nowrap text-ink-muted">{formatDate(d.createdAt)}</Cell>
                  </tr>
                ))}
              </Table>
            )}
          </section>

          <section className="mt-10">
            <h2 className="font-display text-lg font-bold text-navy">History</h2>
            <form onSubmit={addNote} className="mt-4 flex flex-wrap items-end gap-2">
              <label className="block flex-1">
                <span className="mb-1 block text-[12px] font-medium text-navy">Add a note</span>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Called the student about the missing transcript"
                  className={`${controlClass} w-full`}
                />
              </label>
              <button type="submit" disabled={busy} className="btn-navy px-4 py-2 text-sm disabled:opacity-60">
                Add note
              </button>
            </form>

            <ul className="mt-6 divide-y divide-line border-y border-line">
              {app.events.map((e) => (
                <li key={e.id} className="py-3">
                  <p className="text-[14px] text-ink">{e.message}</p>
                  <p className="mt-0.5 text-[12px] text-ink-muted">
                    {e.actor?.fullName || "System"} · {formatDate(e.createdAt)}
                    {e.toStatus && ` · ${humanise(e.toStatus)}`}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <div className="panel p-5">
            <p className="text-[12px] text-ink-muted">Current stage</p>
            <div className="mt-2"><StatusTag value={app.status} /></div>

            <label className="mt-5 block">
              <span className="mb-1 block text-[12px] font-medium text-navy">Move to</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                className={`${controlClass} w-full`}
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{humanise(s)}</option>
                ))}
              </select>
            </label>

            <label className="mt-3 block">
              <span className="mb-1 block text-[12px] font-medium text-navy">Note for the history</span>
              <input
                type="text"
                value={statusMessage}
                onChange={(e) => setStatusMessage(e.target.value)}
                placeholder="Optional"
                className={`${controlClass} w-full`}
              />
            </label>

            <button
              type="button"
              disabled={busy || status === app.status}
              onClick={() => {
                patch({ status, message: statusMessage || undefined });
                setStatusMessage("");
              }}
              className="btn-primary mt-4 w-full disabled:opacity-50"
            >
              {busy ? "Saving…" : "Update stage"}
            </button>

            {staff.length > 0 && (
              <label className="mt-6 block border-t border-line pt-5">
                <span className="mb-1 block text-[12px] font-medium text-navy">Counsellor</span>
                <select
                  value={app.counsellorId ?? ""}
                  onChange={(e) => patch({ counsellorId: e.target.value === "" ? null : Number(e.target.value) })}
                  className={`${controlClass} w-full`}
                >
                  <option value="">Unassigned</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName}</option>
                  ))}
                </select>
              </label>
            )}

            {actionError && <ErrorNote>{actionError}</ErrorNote>}
          </div>
        </aside>
      </div>
    </>
  );
}
