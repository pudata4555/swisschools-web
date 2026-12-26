"use client";

import { useEffect, useState } from "react";
import { portalApi } from "@/components/PortalShell";
import { Cell, controlClass, ErrorNote, Loading, PageHead, Table } from "@/components/admin/ui";
import { loadProfile, proposeChange, type ProgRow } from "../data";

const FIELDS: [string, string, "text" | "textarea" | "number" | "level"][] = [
  ["name", "Programme name", "text"], ["level", "Level", "level"], ["degreeAwarded", "Degree awarded", "text"],
  ["duration", "Duration", "text"], ["language", "Language of instruction", "text"], ["location", "Campus", "text"],
  ["intakes", "Intakes", "text"], ["ects", "ECTS credits", "number"], ["tuitionAmount", "Tuition (CHF)", "number"],
  ["tuitionPeriod", "Tuition per (semester, year, programme)", "text"], ["applicationDeadline", "Application deadline", "textarea"],
  ["about", "About the programme", "textarea"],
];
const LEVELS = ["Bachelor", "Masters", "MBA", "Doctorate", "Diploma", "Certificate"];
const blank = Object.fromEntries(FIELDS.map(([k]) => [k, ""])) as Record<string, string>;

export default function InstitutionProgrammes() {
  const [list, setList] = useState<ProgRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [before, setBefore] = useState<Record<string, string>>(blank);
  const [form, setForm] = useState<Record<string, string>>(blank);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => { loadProfile().then((d) => setList(d.programmes)).catch((e) => setError((e as Error).message)); }, []);

  async function open(id: number | "new") {
    setError(null);
    setNotice(null);
    if (id === "new") { setBefore(blank); setForm({ ...blank, level: "Masters" }); setEditing("new"); return; }
    try {
      const { programme } = await portalApi<{ programme: Record<string, unknown> }>("institution", `/programmes/${id}`);
      const v = Object.fromEntries(FIELDS.map(([k]) => [k, programme[k] == null ? "" : String(k === "tuitionAmount" ? Number(programme[k]) : programme[k])]));
      setBefore(v);
      setForm(v);
      setEditing(id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await proposeChange("PROGRAMME", before, form, editing === "new" ? undefined : (editing as number));
      setNotice(r.message);
      setEditing(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHead title="Programmes" intro="Correct a programme or propose a new one. Changes go live once SwisSchools approves them.">
        <button type="button" onClick={() => open("new")} className="rounded-md bg-navy px-4 py-2 text-[14px] font-semibold text-white">Propose a new programme</button>
      </PageHead>
      {notice && <p className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-[14px] text-emerald-800">{notice}</p>}
      {editing !== null && (
        <form onSubmit={submit} className="mt-6 grid gap-4 rounded-lg border border-line bg-white p-5 sm:grid-cols-2">
          <p className="sm:col-span-2 text-[15px] font-semibold text-navy">{editing === "new" ? "New programme" : `Edit ${before.name}`}</p>
          {FIELDS.map(([k, label, type]) => (
            <label key={k} className={`block text-[13px] font-semibold text-navy ${type === "textarea" ? "sm:col-span-2" : ""}`}>
              {label}
              {type === "textarea" ? (
                <textarea rows={k === "about" ? 6 : 2} value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className={`${controlClass} mt-1 w-full font-normal`} />
              ) : type === "level" ? (
                <select value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className={`${controlClass} mt-1 w-full font-normal`}>
                  {LEVELS.map((l) => <option key={l} value={l}>{l === "Masters" ? "Master's" : l}</option>)}
                </select>
              ) : (
                <input type={type === "number" ? "number" : "text"} min={0} required={k === "name"} value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className={`${controlClass} mt-1 w-full font-normal`} />
              )}
            </label>
          ))}
          {error && <div className="sm:col-span-2"><ErrorNote>{error}</ErrorNote></div>}
          <div className="sm:col-span-2 flex gap-2">
            <button type="submit" disabled={busy} className="rounded-md bg-brand px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">{busy ? "Sending…" : "Send for approval"}</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-md border border-line px-4 py-2 text-[14px] text-navy">Cancel</button>
          </div>
        </form>
      )}
      {!list ? (error ? <ErrorNote>{error}</ErrorNote> : <Loading />) : (
        <Table head={["Programme", "Level", "Language", "Intakes", "Shown", ""]}>
          {list.map((p) => (
            <tr key={p.id}>
              <Cell className="font-semibold text-navy">{p.name}</Cell>
              <Cell>{p.level}</Cell>
              <Cell className="text-ink-muted">{p.language || "—"}</Cell>
              <Cell className="text-ink-muted">{p.intakes || "—"}</Cell>
              <Cell>{p.active ? "Yes" : "No"}</Cell>
              <Cell className="text-right"><button type="button" onClick={() => open(p.id)} className="text-[13px] font-semibold text-navy hover:text-brand">Edit</button></Cell>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
