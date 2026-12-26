"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { portalApi } from "@/components/PortalShell";
import { Cell, controlClass, Empty, ErrorNote, Loading, PageHead, Pager, Table } from "@/components/admin/ui";

type S = { id: number; fullName: string; email: string; phone: string | null; createdAt: string; _count: { applications: number; documents: number } };
const EMPTY = { fullName: "", email: "", phone: "", password: "" };

export default function PartnerStudents() {
  const [items, setItems] = useState<S[] | null>(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, perPage: 25 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    portalApi<{ items: S[]; meta: typeof meta }>("partner", `/students?page=${page}${q ? `&q=${encodeURIComponent(q)}` : ""}`)
      .then((d) => { setItems(d.items); setMeta(d.meta); })
      .catch((e) => setError((e as Error).message));
  }, [page, q]);
  useEffect(load, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await portalApi("partner", "/students", { method: "POST", body: form });
      setNotice(`${form.fullName} is registered. Share the password with them; they can log in at swisschools.com/login.`);
      setForm(EMPTY);
      setOpen(false);
      load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div>
      <PageHead title="My students" intro="Students you have registered. Open one to apply for a programme.">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search" className={controlClass} aria-label="Search students" />
        <button type="button" onClick={() => setOpen((o) => !o)} className="rounded-md bg-navy px-4 py-2 text-[14px] font-semibold text-white">{open ? "Cancel" : "Add a student"}</button>
      </PageHead>
      {notice && <p className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-[14px] text-emerald-800">{notice}</p>}
      {open && (
        <form onSubmit={add} className="mt-6 grid gap-4 rounded-lg border border-line bg-white p-5 sm:grid-cols-2">
          <label className="block text-[13px] font-semibold text-navy">Full name<input required value={form.fullName} onChange={set("fullName")} className={`${controlClass} mt-1 w-full font-normal`} /></label>
          <label className="block text-[13px] font-semibold text-navy">Email<input required type="email" value={form.email} onChange={set("email")} className={`${controlClass} mt-1 w-full font-normal`} /></label>
          <label className="block text-[13px] font-semibold text-navy">Phone or WhatsApp<input value={form.phone} onChange={set("phone")} className={`${controlClass} mt-1 w-full font-normal`} /></label>
          <label className="block text-[13px] font-semibold text-navy">Password for the student
            <input required value={form.password} onChange={set("password")} autoComplete="new-password" className={`${controlClass} mt-1 w-full font-normal`} />
            <span className="mt-1 block text-[12px] font-normal text-ink-muted">At least 8 characters with a letter and a number.</span>
          </label>
          {formError && <div className="sm:col-span-2"><ErrorNote>{formError}</ErrorNote></div>}
          <div className="sm:col-span-2"><button type="submit" disabled={busy} className="rounded-md bg-brand px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">{busy ? "Registering…" : "Register student"}</button></div>
        </form>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
      {!items ? (!error && <Loading />) : items.length === 0 ? <Empty>No students yet.</Empty> : (
        <>
          <Table head={["Student", "Phone", "Applications", "Documents", "Registered"]}>
            {items.map((s) => (
              <tr key={s.id}>
                <Cell><Link href={`/partner/students/${s.id}`} className="font-semibold text-navy hover:text-brand">{s.fullName}</Link><p className="text-[12.5px] text-ink-muted">{s.email}</p></Cell>
                <Cell>{s.phone || "—"}</Cell>
                <Cell>{s._count.applications}</Cell>
                <Cell>{s._count.documents}</Cell>
                <Cell className="text-ink-muted">{new Date(s.createdAt).toLocaleDateString("en-GB")}</Cell>
              </tr>
            ))}
          </Table>
          <Pager meta={meta} onPage={setPage} />
        </>
      )}
    </div>
  );
}
