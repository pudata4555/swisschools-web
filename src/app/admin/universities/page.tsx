"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { Cell, controlClass, Empty, ErrorNote, Loading, PageHead, Table } from "@/components/admin/ui";

type University = {
  id: number;
  name: string;
  slug: string;
  city: string | null;
  canton: string | null;
  kind: string | null;
  website: string | null;
  imageUrl: string | null;
  description: string | null;
  active: boolean;
  _count?: { programmes: number };
};

const EMPTY = { name: "", city: "", canton: "", kind: "", website: "", imageUrl: "", description: "" };

const FIELDS = [
  ["name", "Name", "ETH Zurich"],
  ["city", "City", "Zurich"],
  ["canton", "Canton", "Zurich"],
  ["kind", "Kind", "Federal institute of technology"],
  ["website", "Website", "https://ethz.ch"],
  ["imageUrl", "Image URL", "https://…"],
] as const;

export default function UniversitiesPage() {
  const [items, setItems] = useState<University[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const load = useCallback(() => {
    setError(null);
    adminApi<{ universities: University[] }>("/universities")
      .then((d) => setItems(d.universities))
      .catch((err) => setError((err as Error).message));
  }, []);

  useEffect(load, [load]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const startAdd = () => {
    setEditingId(null);
    setForm(EMPTY);
    setFormError(null);
    setShowForm(true);
  };

  const startEdit = (u: University) => {
    setEditingId(u.id);
    setForm({
      name: u.name,
      city: u.city ?? "",
      canton: u.canton ?? "",
      kind: u.kind ?? "",
      website: u.website ?? "",
      imageUrl: u.imageUrl ?? "",
      description: u.description ?? "",
    });
    setFormError(null);
    setShowForm(true);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const close = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY);
    setFormError(null);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      if (editingId === null) {
        await adminApi("/universities", { method: "POST", body: form });
      } else {
        await adminApi(`/universities/${editingId}`, { method: "PATCH", body: form });
      }
      close();
      load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  /** Hiding keeps the record and its programmes; it just drops off the site. */
  async function toggleActive(u: University) {
    setError(null);
    try {
      await adminApi(`/universities/${u.id}`, { method: "PATCH", body: { active: !u.active } });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <>
      <PageHead title="Universities" intro="Swiss institutions shown on the public site.">
        <button type="button" onClick={showForm ? close : startAdd} className="btn-navy px-4 py-2 text-sm">
          {showForm ? "Cancel" : "Add university"}
        </button>
      </PageHead>

      {showForm && (
        <form onSubmit={submit} className="panel mt-6 grid gap-4 p-5 sm:grid-cols-2">
          <p className="sm:col-span-2 text-[13px] font-semibold text-navy">
            {editingId === null ? "New university" : `Editing ${form.name || "university"}`}
          </p>
          {FIELDS.map(([key, label, placeholder]) => (
            <label key={key} className="block">
              <span className="mb-1 block text-[12px] font-medium text-navy">{label}</span>
              <input
                type="text"
                value={form[key]}
                onChange={set(key)}
                placeholder={placeholder}
                required={key === "name"}
                className={`${controlClass} w-full`}
              />
            </label>
          ))}
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-[12px] font-medium text-navy">Description</span>
            <textarea value={form.description} onChange={set("description")} rows={4} className={`${controlClass} w-full`} />
          </label>
          <div className="sm:col-span-2">
            {formError && <ErrorNote>{formError}</ErrorNote>}
            <div className="mt-2 flex gap-2">
              <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
                {busy ? "Saving…" : editingId === null ? "Create university" : "Save changes"}
              </button>
              <button type="button" onClick={close} className="btn-ghost">Cancel</button>
            </div>
          </div>
        </form>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items && !error && <Loading />}
      {items && items.length === 0 && (
        <Empty>No universities yet. Add one here, or run the catalogue import.</Empty>
      )}

      {items && items.length > 0 && (
        <Table head={["Name", "City", "Kind", "Programmes", "Website", "Shown", ""]}>
          {items.map((u) => (
            <tr key={u.id} className={u.active ? undefined : "opacity-55"}>
              <Cell className="font-semibold text-navy">{u.name}</Cell>
              <Cell className="text-ink-muted">{u.city || "—"}</Cell>
              <Cell className="text-ink-muted">{u.kind || "—"}</Cell>
              <Cell>{u._count?.programmes ?? 0}</Cell>
              <Cell>
                {u.website ? (
                  <a href={u.website} target="_blank" rel="noreferrer" className="text-brand">Visit</a>
                ) : (
                  <span className="text-ink-muted">—</span>
                )}
              </Cell>
              <Cell>
                <button
                  type="button"
                  onClick={() => toggleActive(u)}
                  className="text-[12px] font-semibold text-ink-muted underline underline-offset-4 hover:text-navy"
                >
                  {u.active ? "Yes" : "Hidden"}
                </button>
              </Cell>
              <Cell>
                <button
                  type="button"
                  onClick={() => startEdit(u)}
                  className="text-[12px] font-semibold text-brand underline underline-offset-4"
                >
                  Edit
                </button>
              </Cell>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
