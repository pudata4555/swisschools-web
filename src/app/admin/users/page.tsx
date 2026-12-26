"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { apiFetch } from "@/lib/auth-client";
import { useAuth } from "@/components/AuthProvider";
import { Cell, controlClass, Empty, ErrorNote, Loading, PageHead, Pager, Table } from "@/components/admin/ui";
import { ALL_ROLES, ROLE_LABEL, type Role } from "@/lib/roles";

type Ref = { id: number; name: string } | null;
type User = {
  id: number; fullName: string; email: string; phone: string | null; role: Role; active: boolean;
  branchId: number | null; agencyId: number | null; universityId: number | null;
  branch: Ref; agency: Ref; university: Ref; createdAt: string;
};
type Lookups = { branches: { id: number; name: string }[]; agencies: { id: number; name: string }[]; universities: { id: number; name: string }[] };

const EMPTY = { fullName: "", email: "", phone: "", role: "COUNSELLOR" as Role, password: "", branchId: "", agencyId: "", universityId: "" };

export default function UsersPage() {
  const { student: me } = useAuth();
  const [items, setItems] = useState<User[] | null>(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, perPage: 50 });
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [assignable, setAssignable] = useState<Role[]>([]);
  const [lookups, setLookups] = useState<Lookups>({ branches: [], agencies: [], universities: [] });
  const [role, setRole] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<User | "new" | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    const qs = new URLSearchParams({ page: String(page), ...(role ? { role } : {}), ...(q ? { q } : {}) });
    adminApi<{ items: User[]; meta: typeof meta; counts: Record<string, number>; assignable: Role[] }>(`/users?${qs}`)
      .then((d) => { setItems(d.items); setMeta(d.meta); setCounts(d.counts); setAssignable(d.assignable); })
      .catch((e) => setError((e as Error).message));
  }, [page, role, q]);
  useEffect(load, [load]);
  useEffect(() => { adminApi<Lookups>("/lookups").then(setLookups).catch(() => {}); }, []);

  const open = (u: User | "new") => {
    setFormError(null);
    setNotice(null);
    setEditing(u);
    setForm(u === "new"
      ? { ...EMPTY, role: assignable.includes("COUNSELLOR") ? "COUNSELLOR" : assignable[0] }
      : { fullName: u.fullName, email: u.email, phone: u.phone ?? "", role: u.role, password: "",
          branchId: u.branchId ? String(u.branchId) : "", agencyId: u.agencyId ? String(u.agencyId) : "", universityId: u.universityId ? String(u.universityId) : "" });
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    const links = {
      branchId: form.branchId ? Number(form.branchId) : null,
      agencyId: form.agencyId ? Number(form.agencyId) : null,
      universityId: form.universityId ? Number(form.universityId) : null,
    };
    try {
      if (editing === "new") {
        await adminApi("/users", { method: "POST", body: { fullName: form.fullName, email: form.email, phone: form.phone, role: form.role, password: form.password, ...links } });
        setNotice(`Account created for ${form.email}. Share the password with them securely; they can change it after logging in.`);
      } else if (editing) {
        await adminApi(`/users/${editing.id}`, {
          method: "PATCH",
          body: { fullName: form.fullName, phone: form.phone, ...(form.role !== editing.role ? { role: form.role } : {}), ...(form.password ? { password: form.password } : {}), ...links },
        });
        setNotice("Saved.");
      }
      setEditing(null);
      load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(u: User) {
    try {
      await adminApi(`/users/${u.id}`, { method: "PATCH", body: { active: !u.active } });
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function sendReset(u: User) {
    try {
      await apiFetch("/api/auth/forgot", { method: "POST", body: { email: u.email } });
      setNotice(`A password reset link has been emailed to ${u.email}.`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const manager = me?.role === "BRANCH_MANAGER";
  const needsBranch = ["BRANCH_MANAGER", "COUNSELLOR", "STUDENT"].includes(form.role);

  return (
    <div>
      <PageHead title="Users and roles" intro={manager ? "The counsellors and students of your branch." : "Every account: staff, students, partner agents and institutions. Choose a role to see what each person can do."}>
        <button type="button" onClick={() => open("new")} className="rounded-md bg-navy px-4 py-2 text-[14px] font-semibold text-white">Add user</button>
      </PageHead>

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => { setRole(""); setPage(1); }} className={`rounded-full border px-3 py-1 text-[13px] ${role === "" ? "border-navy bg-navy text-white" : "border-line text-navy"}`}>
          All ({Object.values(counts).reduce((a, b) => a + b, 0)})
        </button>
        {ALL_ROLES.filter((r) => counts[r] || assignable.includes(r)).map((r) => (
          <button key={r} type="button" onClick={() => { setRole(r); setPage(1); }} className={`rounded-full border px-3 py-1 text-[13px] ${role === r ? "border-navy bg-navy text-white" : "border-line text-navy"}`}>
            {ROLE_LABEL[r]} ({counts[r] ?? 0})
          </button>
        ))}
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Name, email or phone" className={`${controlClass} ml-auto`} aria-label="Search users" />
      </div>

      {notice && <p className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-[14px] text-emerald-800">{notice}</p>}

      {editing && (
        <form onSubmit={save} className="mt-6 rounded-lg border border-line bg-white p-5">
          <h2 className="text-[16px] font-semibold text-navy">{editing === "new" ? "New user" : `Edit ${editing.fullName}`}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-[13px] font-semibold text-navy">Full name
              <input required value={form.fullName} onChange={set("fullName")} className={`${controlClass} mt-1 w-full font-normal`} />
            </label>
            <label className="block text-[13px] font-semibold text-navy">Email
              <input required type="email" disabled={editing !== "new"} value={form.email} onChange={set("email")} className={`${controlClass} mt-1 w-full font-normal disabled:bg-paper`} />
            </label>
            <label className="block text-[13px] font-semibold text-navy">Phone
              <input value={form.phone} onChange={set("phone")} className={`${controlClass} mt-1 w-full font-normal`} />
            </label>
            <label className="block text-[13px] font-semibold text-navy">Role
              <select value={form.role} onChange={set("role")} disabled={editing !== "new" && editing.id === me?.id} className={`${controlClass} mt-1 w-full font-normal`}>
                {assignable.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
            </label>
            {needsBranch && !manager && (
              <label className="block text-[13px] font-semibold text-navy">Branch {form.role === "BRANCH_MANAGER" && <span className="text-brand">*</span>}
                <select value={form.branchId} onChange={set("branchId")} className={`${controlClass} mt-1 w-full font-normal`}>
                  <option value="">No branch</option>
                  {lookups.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </label>
            )}
            {(form.role === "PARTNER" || form.role === "STUDENT") && !manager && (
              <label className="block text-[13px] font-semibold text-navy">Partner agency {form.role === "PARTNER" && <span className="text-brand">*</span>}
                <select value={form.agencyId} onChange={set("agencyId")} className={`${controlClass} mt-1 w-full font-normal`}>
                  <option value="">None</option>
                  {lookups.agencies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
            )}
            {form.role === "INSTITUTION" && (
              <label className="block text-[13px] font-semibold text-navy">University <span className="text-brand">*</span>
                <select value={form.universityId} onChange={set("universityId")} className={`${controlClass} mt-1 w-full font-normal`}>
                  <option value="">Choose…</option>
                  {lookups.universities.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </label>
            )}
            <label className="block text-[13px] font-semibold text-navy">{editing === "new" ? "Password" : "New password (leave empty to keep)"}
              <input type="text" autoComplete="new-password" required={editing === "new"} value={form.password} onChange={set("password")} className={`${controlClass} mt-1 w-full font-normal`} />
              <span className="mt-1 block text-[12px] font-normal text-ink-muted">At least 8 characters with a letter and a number.</span>
            </label>
          </div>
          <RoleHelp role={form.role} />
          {formError && <ErrorNote>{formError}</ErrorNote>}
          <div className="mt-5 flex gap-2">
            <button type="submit" disabled={busy} className="rounded-md bg-brand px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-md border border-line px-4 py-2 text-[14px] text-navy">Cancel</button>
          </div>
        </form>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items ? (!error && <Loading />) : items.length === 0 ? (
        <Empty>No accounts match.</Empty>
      ) : (
        <>
          <Table head={["Name", "Role", "Linked to", "Status", ""]}>
            {items.map((u) => (
              <tr key={u.id}>
                <Cell>
                  <p className="font-semibold text-navy">{u.fullName}</p>
                  <p className="text-[12.5px] text-ink-muted">{u.email}</p>
                </Cell>
                <Cell>{ROLE_LABEL[u.role] ?? u.role}</Cell>
                <Cell className="text-[13px]">{[u.branch?.name, u.agency?.name, u.university?.name].filter(Boolean).join(" · ") || "—"}</Cell>
                <Cell>
                  <button type="button" disabled={!assignable.includes(u.role) || u.id === me?.id} onClick={() => toggleActive(u)} className={`text-[13px] font-semibold disabled:cursor-default ${u.active ? "text-emerald-700" : "text-brand"}`}>
                    {u.active ? "Active" : "Deactivated"}
                  </button>
                </Cell>
                <Cell className="whitespace-nowrap text-right">
                  {assignable.includes(u.role) && (
                    <>
                      <button type="button" onClick={() => open(u)} className="text-[13px] font-semibold text-navy hover:text-brand">Edit</button>
                      <button type="button" onClick={() => sendReset(u)} className="ml-3 text-[13px] text-ink-muted hover:text-brand">Email reset link</button>
                    </>
                  )}
                </Cell>
              </tr>
            ))}
          </Table>
          <Pager meta={meta} onPage={setPage} />
        </>
      )}
    </div>
  );
}

const HELP: Record<Role, string> = {
  SUPER_ADMIN: "Everything, including creating and removing other admins.",
  ADMIN: "Everything except super admin accounts: catalogue, website content, users, approvals and all students.",
  BRANCH_MANAGER: "The students, applications, documents and service requests of their branch, and its counsellors and students under Users.",
  COUNSELLOR: "Students, applications, documents, service requests and leads. With a branch, only that branch's students.",
  STUDENT: "Their own dashboard: shortlist, applications, documents, services.",
  PARTNER: "The partner portal: register students for their agency, apply for them and follow every application.",
  INSTITUTION: "The institution portal: propose changes to their university page and programmes (an admin approves), and see and decide on applications.",
};

function RoleHelp({ role }: { role: Role }) {
  return <p className="mt-4 rounded-md bg-paper px-3.5 py-2.5 text-[13px] text-ink-muted"><span className="font-semibold text-navy">{ROLE_LABEL[role]}:</span> {HELP[role]}</p>;
}
