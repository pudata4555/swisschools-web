"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, formatDate } from "@/lib/admin-api";
import { useAuth } from "@/components/AuthProvider";
import { Cell, controlClass, Empty, ErrorNote, Loading, PageHead, Table } from "@/components/admin/ui";

type Staff = {
  id: number;
  fullName: string;
  email: string;
  role: "ADMIN" | "COUNSELLOR" | "STUDENT";
  active: boolean;
  createdAt: string;
};

const EMPTY = { fullName: "", email: "", password: "", role: "COUNSELLOR" };

export default function StaffPage() {
  const { student: me } = useAuth();
  const [items, setItems] = useState<Staff[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    adminApi<{ staff: Staff[] }>("/staff")
      .then((d) => setItems(d.staff))
      .catch((err) => setError((err as Error).message));
  }, []);

  useEffect(load, [load]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await adminApi("/staff", { method: "POST", body: form });
      setCreated(form.email);
      setForm(EMPTY);
      setShowForm(false);
      load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function update(id: number, body: Record<string, unknown>) {
    try {
      await adminApi(`/users/${id}`, { method: "PATCH", body });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <>
      <PageHead title="Staff" intro="Counsellors and admins who can sign in to this panel.">
        <button type="button" onClick={() => setShowForm((v) => !v)} className="btn-navy px-4 py-2 text-sm">
          {showForm ? "Cancel" : "Add staff member"}
        </button>
      </PageHead>

      {created && (
        <p className="mt-6 rounded-md border border-navy/20 bg-navy/[0.04] px-3.5 py-3 text-[14px] text-navy">
          Account created for {created}. Pass them the password you set, and ask them to change it after their first
          login.
        </p>
      )}

      {showForm && (
        <form onSubmit={create} className="panel mt-6 grid gap-4 p-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-navy">Full name</span>
            <input type="text" value={form.fullName} onChange={set("fullName")} required className={`${controlClass} w-full`} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-navy">Email</span>
            <input type="email" value={form.email} onChange={set("email")} required className={`${controlClass} w-full`} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-navy">Role</span>
            <select value={form.role} onChange={set("role")} className={`${controlClass} w-full`}>
              <option value="COUNSELLOR">Counsellor</option>
              <option value="ADMIN">Admin</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-navy">Temporary password</span>
            <input
              type="text"
              value={form.password}
              onChange={set("password")}
              required
              placeholder="8+ characters, letters and numbers"
              className={`${controlClass} w-full`}
            />
          </label>
          <div className="sm:col-span-2">
            {formError && <ErrorNote>{formError}</ErrorNote>}
            <button type="submit" disabled={busy} className="btn-primary mt-2 disabled:opacity-60">
              {busy ? "Creating…" : "Create account"}
            </button>
          </div>
        </form>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items && !error && <Loading />}
      {items && items.length === 0 && <Empty>No staff accounts yet.</Empty>}

      {items && items.length > 0 && (
        <Table head={["Name", "Email", "Role", "Active", "Added", ""]}>
          {items.map((s) => {
            const isMe = s.id === me?.id;
            return (
              <tr key={s.id}>
                <Cell className="font-semibold text-navy">
                  {s.fullName}
                  {isMe && <span className="ml-2 text-[11px] font-normal text-ink-muted">you</span>}
                </Cell>
                <Cell className="text-ink-muted">{s.email}</Cell>
                <Cell>
                  {isMe ? (
                    s.role === "ADMIN" ? "Admin" : "Counsellor"
                  ) : (
                    <select
                      value={s.role}
                      onChange={(e) => update(s.id, { role: e.target.value })}
                      className={`${controlClass} py-1 text-[13px]`}
                    >
                      <option value="COUNSELLOR">Counsellor</option>
                      <option value="ADMIN">Admin</option>
                      <option value="STUDENT">Student</option>
                    </select>
                  )}
                </Cell>
                <Cell>{s.active ? "Yes" : "No"}</Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(s.createdAt)}</Cell>
                <Cell>
                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => update(s.id, { active: !s.active })}
                      className="text-[13px] font-semibold text-brand"
                    >
                      {s.active ? "Disable" : "Enable"}
                    </button>
                  )}
                </Cell>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
}
