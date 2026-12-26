"use client";

import { useCallback, useEffect, useState } from "react";
import DocLink from "@/components/DocLink";
import Link from "next/link";
import { useParams } from "next/navigation";
import { adminApi, formatDate } from "@/lib/admin-api";
import { Cell, controlClass, Empty, ErrorNote, Loading, PageHead, StatusTag, Table } from "@/components/admin/ui";
import Conversation from "@/components/admin/Conversation";

type StudentDetail = {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  country: string | null;
  emailVerified: boolean;
  active: boolean;
  createdAt: string;
  applications: {
    id: number; reference: string; status: string; intake: string | null; updatedAt: string;
    programme: { id: number; name: string; level: string; university: { name: string } };
  }[];
  documents: { id: number; kind: string; originalName: string; status: string; createdAt: string }[];
  tasks: { id: number; title: string; dueDate: string | null; done: boolean }[];
  serviceRequests: { id: number; kind: string; status: string; details: string; createdAt: string }[];
  shortlist: { id: number; programme: { id: number; name: string; university: { name: string } } }[];
};

export default function StudentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [taskBusy, setTaskBusy] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    adminApi<{ student: StudentDetail }>(`/students/${id}`)
      .then((d) => setStudent(d.student))
      .catch((err) => setError((err as Error).message));
  }, [id]);

  useEffect(load, [load]);

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim() || !student) return;
    setTaskBusy(true);
    setTaskError(null);
    try {
      await adminApi("/tasks", {
        method: "POST",
        body: { studentId: student.id, title: taskTitle.trim(), dueDate: taskDue || undefined },
      });
      setTaskTitle("");
      setTaskDue("");
      load();
    } catch (err) {
      setTaskError((err as Error).message);
    } finally {
      setTaskBusy(false);
    }
  }

  async function removeTask(taskId: number) {
    await adminApi(`/tasks/${taskId}`, { method: "DELETE" }).catch(() => {});
    load();
  }

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!student) return <Loading />;

  return (
    <>
      <PageHead title={student.fullName} intro={student.email}>
        <Link href="/admin/students" className="btn-ghost px-4 py-2 text-sm">Back to students</Link>
      </PageHead>

      <dl className="facts mt-6 max-w-lg">
        <div><dt>Phone</dt><dd>{student.phone || "—"}</dd></div>
        <div><dt>Country</dt><dd>{student.country || "—"}</dd></div>
        <div><dt>Email confirmed</dt><dd>{student.emailVerified ? "Yes" : "No"}</dd></div>
        <div><dt>Account active</dt><dd>{student.active ? "Yes" : "No"}</dd></div>
        <div><dt>Joined</dt><dd>{formatDate(student.createdAt)}</dd></div>
      </dl>

      <section className="mt-12">
        <h2 className="font-display text-lg font-bold text-navy">Applications</h2>
        {student.applications.length === 0 ? (
          <Empty>No applications yet.</Empty>
        ) : (
          <Table head={["Reference", "Programme", "Intake", "Status", "Updated"]}>
            {student.applications.map((a) => (
              <tr key={a.id}>
                <Cell>
                  <Link href={`/admin/applications/${a.id}`} className="font-semibold text-navy hover:text-brand">
                    {a.reference}
                  </Link>
                </Cell>
                <Cell>
                  {a.programme.name}
                  <span className="block text-[12px] text-ink-muted">
                    {a.programme.level} · {a.programme.university.name}
                  </span>
                </Cell>
                <Cell className="text-ink-muted">{a.intake || "—"}</Cell>
                <Cell><StatusTag value={a.status} /></Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(a.updatedAt)}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </section>

      <section className="mt-12">
        <h2 className="font-display text-lg font-bold text-navy">Documents</h2>
        {student.documents.length === 0 ? (
          <Empty>Nothing uploaded yet.</Empty>
        ) : (
          <Table head={["File", "Kind", "Status", "Uploaded", ""]}>
            {student.documents.map((d) => (
              <tr key={d.id}>
                <Cell><DocLink id={d.id} name={d.originalName} /></Cell>
                <Cell className="text-ink-muted">{d.kind}</Cell>
                <Cell><StatusTag value={d.status} /></Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(d.createdAt)}</Cell>
                <Cell>
                  <Link href="/admin/documents" className="text-[13px] font-semibold text-brand">Review</Link>
                </Cell>
              </tr>
            ))}
          </Table>
        )}
      </section>

      <section className="mt-12">
        <h2 className="font-display text-lg font-bold text-navy">Tasks</h2>
        <form onSubmit={addTask} className="mt-4 flex flex-wrap items-end gap-2">
          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-navy">New task</span>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Upload IELTS scorecard"
              className={`${controlClass} w-72`}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-navy">Due</span>
            <input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} className={controlClass} />
          </label>
          <button type="submit" disabled={taskBusy} className="btn-navy px-4 py-2 text-sm disabled:opacity-60">
            {taskBusy ? "Adding…" : "Add task"}
          </button>
        </form>
        {taskError && <ErrorNote>{taskError}</ErrorNote>}

        {student.tasks.length === 0 ? (
          <Empty>No tasks set for this student.</Empty>
        ) : (
          <Table head={["Task", "Due", "Done", ""]}>
            {student.tasks.map((t) => (
              <tr key={t.id}>
                <Cell>{t.title}</Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(t.dueDate)}</Cell>
                <Cell>{t.done ? "Yes" : "No"}</Cell>
                <Cell>
                  <button type="button" onClick={() => removeTask(t.id)} className="text-[13px] font-semibold text-brand">
                    Remove
                  </button>
                </Cell>
              </tr>
            ))}
          </Table>
        )}
      </section>

      <section className="mt-12">
        <h2 className="font-display text-lg font-bold text-navy">Service requests</h2>
        {student.serviceRequests.length === 0 ? (
          <Empty>No requests from this student.</Empty>
        ) : (
          <Table head={["Kind", "Details", "Status", "Raised"]}>
            {student.serviceRequests.map((s) => (
              <tr key={s.id}>
                <Cell>{s.kind}</Cell>
                <Cell className="max-w-md text-ink-muted">{s.details}</Cell>
                <Cell><StatusTag value={s.status} /></Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(s.createdAt)}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </section>

      <section className="mt-12 border-t border-line pt-8">
        <Conversation studentId={student.id} />
      </section>

      <section className="mt-12">
        <h2 className="font-display text-lg font-bold text-navy">Shortlist</h2>
        {student.shortlist.length === 0 ? (
          <Empty>Nothing saved yet.</Empty>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {student.shortlist.map((s) => (
              <li key={s.id} className="py-3 text-[14px]">
                {s.programme.name}
                <span className="block text-[12px] text-ink-muted">{s.programme.university.name}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
