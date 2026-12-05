"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { apiFetch } from "@/lib/auth-client";
import { Cell, controlClass, Empty, ErrorNote, Loading, PageHead, Table } from "@/components/admin/ui";

type University = {
  id: number;
  name: string;
  slug: string;
  city: string | null;
  canton: string | null;
  kind: string | null;
  website: string | null;
  active?: boolean;
  _count?: { programmes: number };
};

const EMPTY = { name: "", city: "", canton: "", kind: "", website: "", imageUrl: "", description: "" };

export default function UniversitiesPage() {
  const [items, setItems] = useState<University[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(() => {
    setError(null);
    apiFetch<{ universities: University[] }>("/api/universities")
      .then((d) => setItems(d.universities))
      .catch((err) => setError((err as Error).message));
  }, []);

  useEffect(load, [load]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await adminApi("/universities", { method: "POST", body: form });
      setForm(EMPTY);
      setShowForm(false);
      load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title="Universities" intro="Swiss institutions shown on the public site.">
        <button type="button" onClick={() => setShowForm((v) => !v)} className="btn-navy px-4 py-2 text-sm">
          {showForm ? "Cancel" : "Add university"}
        </button>
      </PageHead>

      {showForm && (
        <form onSubmit={create} className="panel mt-6 grid gap-4 p-5 sm:grid-cols-2">
          {([
            ["name", "Name", "ETH Zurich"],
            ["city", "City", "Zurich"],
            ["canton", "Canton", "Zurich"],
            ["kind", "Kind", "Federal institute of technology"],
            ["website", "Website", "https://ethz.ch"],
            ["imageUrl", "Image URL", "https://…"],
          ] as const).map(([key, label, placeholder]) => (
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
            <button type="submit" disabled={busy} className="btn-primary mt-2 disabled:opacity-60">
              {busy ? "Saving…" : "Create university"}
            </button>
          </div>
        </form>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items && !error && <Loading />}
      {items && items.length === 0 && (
        <Empty>No universities yet. Add them here, or import the existing data into MariaDB.</Empty>
      )}

      {items && items.length > 0 && (
        <Table head={["Name", "City", "Kind", "Programmes", "Website"]}>
          {items.map((u) => (
            <tr key={u.id}>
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
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
