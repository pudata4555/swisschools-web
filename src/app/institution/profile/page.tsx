"use client";

import { useEffect, useState } from "react";
import { controlClass, ErrorNote, Loading, PageHead } from "@/components/admin/ui";
import { loadProfile, proposeChange, type Uni } from "../data";

const FIELDS: [string, string, "text" | "textarea" | "number" | "period"][] = [
  ["city", "City", "text"], ["canton", "Canton", "text"], ["kind", "Type of institution", "text"], ["website", "Website", "text"],
  ["imageUrl", "Main image URL", "text"], ["logoUrl", "Logo URL", "text"], ["ranking", "Ranking", "text"],
  ["intlFeeBachelor", "International fee, Bachelor's (CHF)", "number"], ["intlFeeMaster", "International fee, Master's (CHF)", "number"],
  ["intlFeeDoctorate", "International fee, Doctorate (CHF)", "number"], ["intlFeePeriod", "Fees are per", "period"],
  ["feeNote", "Fee note", "text"], ["description", "About the university (HTML allowed)", "textarea"],
];

const norm = (u: Uni) => Object.fromEntries(FIELDS.map(([k]) => [k, u[k] == null ? "" : k.startsWith("intlFee") && k !== "intlFeePeriod" ? String(Number(u[k])) : String(u[k])]));

export default function InstitutionProfile() {
  const [uni, setUni] = useState<Uni | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => { loadProfile().then((d) => { setUni(d.university); setForm(norm(d.university)); }).catch((e) => setError((e as Error).message)); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!uni) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const r = await proposeChange("UNIVERSITY", norm(uni), form);
      setNotice(r.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!uni) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />;
  return (
    <div>
      <PageHead title="University page" intro="Change anything below and send it. SwisSchools checks it and publishes it, usually within two working days." />
      <form onSubmit={submit} className="mt-6 grid gap-4 rounded-lg border border-line bg-white p-5 sm:grid-cols-2">
        {FIELDS.map(([k, label, type]) => (
          <label key={k} className={`block text-[13px] font-semibold text-navy ${type === "textarea" ? "sm:col-span-2" : ""}`}>
            {label}
            {type === "textarea" ? (
              <textarea rows={10} value={form[k] ?? ""} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className={`${controlClass} mt-1 w-full font-normal`} />
            ) : type === "period" ? (
              <select value={form[k] || "semester"} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className={`${controlClass} mt-1 w-full font-normal`}>
                <option value="semester">Semester</option><option value="year">Year</option>
              </select>
            ) : (
              <input type={type === "number" ? "number" : "text"} min={0} value={form[k] ?? ""} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className={`${controlClass} mt-1 w-full font-normal`} />
            )}
          </label>
        ))}
        {error && <div className="sm:col-span-2"><ErrorNote>{error}</ErrorNote></div>}
        {notice && <p className="sm:col-span-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-[14px] text-emerald-800">{notice}</p>}
        <div className="sm:col-span-2"><button type="submit" disabled={busy} className="rounded-md bg-brand px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">{busy ? "Sending…" : "Send for approval"}</button></div>
      </form>
    </div>
  );
}
