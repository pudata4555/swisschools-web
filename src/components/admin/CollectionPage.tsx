"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { Cell, controlClass, Empty, ErrorNote, Loading, PageHead, Table } from "@/components/admin/ui";

// One editor for every admin-managed collection. A page describes its fields
// and columns; this does the list, the add/edit form, publishing and delete.

export type Field = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "bool" | "select" | "date" | "lines" | "steps" | "html";
  options?: { value: string; label: string }[];
  required?: boolean;
  hint?: string;
  wide?: boolean;
  placeholder?: string;
  /** For a bool on a new item; "active" is on by default. */
  defaultOn?: boolean;
};

export type Column = { key: string; label: string; render?: (row: Row) => React.ReactNode };

type Row = Record<string, unknown> & { id: number };

/** Steps are stored as JSON [{title, body}] and edited as "Title | what happens" lines. */
const stepsToText = (v: unknown) => {
  try {
    const arr = typeof v === "string" ? JSON.parse(v) : v;
    return Array.isArray(arr) ? arr.map((s: { title?: string; body?: string }) => `${s.title ?? ""} | ${s.body ?? ""}`).join("\n") : "";
  } catch {
    return "";
  }
};
const textToSteps = (t: string) =>
  JSON.stringify(
    t.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
      const [title, ...rest] = l.split("|");
      return { title: title.trim(), body: rest.join("|").trim() };
    }),
  );

const toForm = (fields: Field[], row?: Row) =>
  Object.fromEntries(
    fields.map((f) => {
      const v = row?.[f.key];
      if (f.type === "bool") return [f.key, row ? Boolean(v) : f.key === "active" || f.defaultOn === true];
      if (f.type === "steps") return [f.key, stepsToText(v)];
      if (f.type === "date") return [f.key, v ? String(v).slice(0, 10) : ""];
      return [f.key, v == null ? "" : String(v)];
    }),
  ) as Record<string, string | boolean>;

const fromForm = (fields: Field[], form: Record<string, string | boolean>) =>
  Object.fromEntries(
    fields.map((f) => {
      const v = form[f.key];
      if (f.type === "bool") return [f.key, Boolean(v)];
      if (f.type === "number") return [f.key, v === "" ? 0 : Number(v)];
      if (f.type === "steps") return [f.key, textToSteps(String(v))];
      if (f.type === "date") return [f.key, v ? String(v) : null];
      return [f.key, v === "" ? null : v];
    }),
  );

export default function CollectionPage({
  collection,
  title,
  intro,
  singular,
  fields,
  columns,
  activeKey = "active",
}: {
  collection: string;
  title: string;
  intro: string;
  singular: string;
  fields: Field[];
  columns: Column[];
  activeKey?: string;
}) {
  const [items, setItems] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [form, setForm] = useState<Record<string, string | boolean>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const load = useCallback(() => {
    setError(null);
    adminApi<{ items: Row[] }>(`/content/${collection}`)
      .then((d) => setItems(d.items))
      .catch((e) => setError((e as Error).message));
  }, [collection]);
  useEffect(load, [load]);

  const open = async (row: Row | "new") => {
    setFormError(null);
    if (row === "new") {
      setForm(toForm(fields));
      setEditing("new");
    } else {
      // The list can leave out long fields (a blog's body); fetch the whole item.
      try {
        const d = await adminApi<{ item: Row }>(`/content/${collection}/${row.id}`);
        setForm(toForm(fields, d.item));
        setEditing(d.item);
      } catch (e) {
        setError((e as Error).message);
        return;
      }
    }
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      const body = fromForm(fields, form);
      if (editing === "new") await adminApi(`/content/${collection}`, { method: "POST", body });
      else if (editing) await adminApi(`/content/${collection}/${editing.id}`, { method: "PATCH", body });
      setEditing(null);
      load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(row: Row) {
    try {
      await adminApi(`/content/${collection}/${row.id}`, { method: "PATCH", body: { [activeKey]: !row[activeKey] } });
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function remove(row: Row) {
    if (!window.confirm(`Delete "${String(row[columns[0].key] ?? "this item")}"? This cannot be undone.`)) return;
    try {
      await adminApi(`/content/${collection}/${row.id}`, { method: "DELETE" });
      if (editing !== "new" && editing?.id === row.id) setEditing(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const shown = useMemo(() => {
    if (!items) return null;
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((r) => columns.some((c) => String(r[c.key] ?? "").toLowerCase().includes(needle)));
  }, [items, q, columns]);

  const set = (key: string, value: string | boolean) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div>
      <PageHead title={title} intro={intro}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className={controlClass} aria-label={`Search ${title}`} />
        <button type="button" onClick={() => open("new")} className="rounded-md bg-navy px-4 py-2 text-[14px] font-semibold text-white">
          Add {singular}
        </button>
      </PageHead>

      {editing && (
        <form onSubmit={save} className="mt-6 rounded-lg border border-line bg-white p-5">
          <h2 className="text-[16px] font-semibold text-navy">{editing === "new" ? `New ${singular}` : `Edit ${singular}`}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {fields.map((f) => {
              const id = `f-${f.key}`;
              const wide = f.wide || ["textarea", "lines", "steps", "html"].includes(f.type ?? "");
              return (
                <div key={f.key} className={wide ? "sm:col-span-2" : ""}>
                  {f.type === "bool" ? (
                    <label className="flex items-center gap-2 text-[14px] text-navy">
                      <input type="checkbox" checked={Boolean(form[f.key])} onChange={(e) => set(f.key, e.target.checked)} />
                      {f.label}
                    </label>
                  ) : (
                    <>
                      <label htmlFor={id} className="block text-[13px] font-semibold text-navy">
                        {f.label} {f.required && <span className="text-brand">*</span>}
                      </label>
                      {f.hint && <p className="text-[12px] text-ink-muted">{f.hint}</p>}
                      {f.type === "select" ? (
                        <select id={id} value={String(form[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} className={`${controlClass} mt-1 w-full`} required={f.required}>
                          <option value="">Choose…</option>
                          {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      ) : wide ? (
                        <textarea
                          id={id}
                          value={String(form[f.key] ?? "")}
                          onChange={(e) => set(f.key, e.target.value)}
                          rows={f.type === "html" ? 16 : f.type === "textarea" ? 4 : 5}
                          placeholder={f.placeholder}
                          className={`${controlClass} mt-1 w-full ${f.type === "html" ? "font-mono text-[13px]" : ""}`}
                          required={f.required}
                        />
                      ) : (
                        <input
                          id={id}
                          type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                          value={String(form[f.key] ?? "")}
                          onChange={(e) => set(f.key, e.target.value)}
                          placeholder={f.placeholder}
                          className={`${controlClass} mt-1 w-full`}
                          required={f.required}
                        />
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
          {formError && <ErrorNote>{formError}</ErrorNote>}
          <div className="mt-5 flex gap-2">
            <button type="submit" disabled={busy} className="rounded-md bg-brand px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">
              {busy ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-md border border-line px-4 py-2 text-[14px] text-navy">
              Cancel
            </button>
          </div>
        </form>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
      {!shown ? (
        !error && <Loading />
      ) : shown.length === 0 ? (
        <Empty>{q ? "Nothing matches that search." : `No ${title.toLowerCase()} yet. Add the first one.`}</Empty>
      ) : (
        <Table head={[...columns.map((c) => c.label), "Shown", ""]}>
          {shown.map((row) => (
            <tr key={row.id}>
              {columns.map((c, i) => (
                <Cell key={c.key} className={i === 0 ? "font-semibold text-navy" : ""}>
                  {c.render ? c.render(row) : String(row[c.key] ?? "—")}
                </Cell>
              ))}
              <Cell>
                <button type="button" onClick={() => toggle(row)} className={`text-[13px] font-semibold ${row[activeKey] ? "text-emerald-700" : "text-ink-muted"}`}>
                  {row[activeKey] ? "Yes" : "No"}
                </button>
              </Cell>
              <Cell className="whitespace-nowrap text-right">
                <button type="button" onClick={() => open(row)} className="text-[13px] font-semibold text-navy hover:text-brand">Edit</button>
                <button type="button" onClick={() => remove(row)} className="ml-3 text-[13px] text-ink-muted hover:text-brand">Delete</button>
              </Cell>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
