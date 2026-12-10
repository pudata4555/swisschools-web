"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, type Meta } from "@/lib/admin-api";
import { apiFetch } from "@/lib/auth-client";
import { Cell, controlClass, Empty, ErrorNote, Loading, Pager, PageHead, Table } from "@/components/admin/ui";

type Programme = {
  id: number;
  name: string;
  level: string;
  duration: string | null;
  language: string | null;
  tuitionAmount: string | null;
  tuitionCurrency: string | null;
  university: { id: number; name: string };
};

type University = { id: number; name: string };

const LEVELS = ["Bachelor", "Masters", "MBA", "Doctorate", "Diploma", "Certificate", "Foundation"];

const EMPTY = {
  universityId: "",
  name: "",
  level: "Bachelor",
  fieldOfStudy: "",
  duration: "",
  language: "English",
  location: "",
  intakes: "",
  tuitionAmount: "",
  tuitionCurrency: "CHF",
  tuitionPeriod: "per year",
  about: "",
};

export default function ProgrammesPage() {
  const [items, setItems] = useState<Programme[] | null>(null);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, perPage: 24 });
  const [universities, setUniversities] = useState<University[]>([]);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(
    (page: number) => {
      setError(null);
      const qs = new URLSearchParams({ page: String(page) });
      if (search) qs.set("q", search);
      apiFetch<{ items: Programme[]; meta: Meta }>(`/api/programmes?${qs}`)
        .then((d) => {
          setItems(d.items);
          setMeta(d.meta);
        })
        .catch((err) => setError((err as Error).message));
    },
    [search],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  useEffect(() => {
    apiFetch<{ universities: University[] }>("/api/universities")
      .then((d) => setUniversities(d.universities))
      .catch(() => setUniversities([]));
  }, []);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await adminApi("/programmes", {
        method: "POST",
        body: {
          ...form,
          universityId: Number(form.universityId),
          tuitionAmount: form.tuitionAmount === "" ? null : Number(form.tuitionAmount),
        },
      });
      setForm(EMPTY);
      setShowForm(false);
      load(1);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title="Programmes" intro="Courses offered by the Swiss universities on the site.">
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          disabled={universities.length === 0}
          className="btn-navy px-4 py-2 text-sm disabled:opacity-50"
        >
          {showForm ? "Cancel" : "Add programme"}
        </button>
      </PageHead>

      {universities.length === 0 && (
        <Empty>Add a university first, then programmes can be attached to it.</Empty>
      )}

      {showForm && universities.length > 0 && (
        <form onSubmit={create} className="panel mt-6 grid gap-4 p-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-navy">University</span>
            <select value={form.universityId} onChange={set("universityId")} required className={`${controlClass} w-full`}>
              <option value="">Choose one</option>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-navy">Level</span>
            <select value={form.level} onChange={set("level")} className={`${controlClass} w-full`}>
              {LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </label>
          {([
            ["name", "Programme name", "MSc Data Science"],
            ["fieldOfStudy", "Field of study", "Computer science"],
            ["duration", "Duration", "2 years"],
            ["language", "Language", "English"],
            ["location", "Location", "Zurich"],
            ["intakes", "Intakes", "September, February"],
            ["tuitionAmount", "Tuition amount", "1580"],
            ["tuitionCurrency", "Currency", "CHF"],
            ["tuitionPeriod", "Period", "per year"],
          ] as const).map(([key, label, placeholder]) => (
            <label key={key} className="block">
              <span className="mb-1 block text-[12px] font-medium text-navy">{label}</span>
              <input
                type={key === "tuitionAmount" ? "number" : "text"}
                value={form[key]}
                onChange={set(key)}
                placeholder={placeholder}
                required={key === "name"}
                className={`${controlClass} w-full`}
              />
            </label>
          ))}
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-[12px] font-medium text-navy">About</span>
            <textarea value={form.about} onChange={set("about")} rows={4} className={`${controlClass} w-full`} />
          </label>
          <div className="sm:col-span-2">
            {formError && <ErrorNote>{formError}</ErrorNote>}
            <button type="submit" disabled={busy} className="btn-primary mt-2 disabled:opacity-60">
              {busy ? "Saving…" : "Create programme"}
            </button>
          </div>
        </form>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(query.trim());
        }}
        className="mt-6 flex flex-wrap gap-2"
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Programme, field or university"
          className={`${controlClass} w-72`}
        />
        <button type="submit" className="btn-navy px-4 py-2 text-sm">Search</button>
      </form>

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items && !error && <Loading />}
      {items && items.length === 0 && universities.length > 0 && <Empty>No programmes match.</Empty>}

      {items && items.length > 0 && (
        <>
          <Table head={["Programme", "University", "Level", "Duration", "Language", "Tuition"]}>
            {items.map((p) => (
              <tr key={p.id}>
                <Cell className="font-semibold text-navy">{p.name}</Cell>
                <Cell className="text-ink-muted">{p.university.name}</Cell>
                <Cell>{p.level}</Cell>
                <Cell className="text-ink-muted">{p.duration || "—"}</Cell>
                <Cell className="text-ink-muted">{p.language || "—"}</Cell>
                <Cell className="whitespace-nowrap text-ink-muted">
                  {p.tuitionAmount ? `${p.tuitionCurrency || ""} ${Number(p.tuitionAmount).toLocaleString()}` : "On request"}
                </Cell>
              </tr>
            ))}
          </Table>
          <Pager meta={meta} onPage={load} />
        </>
      )}
    </>
  );
}
