"use client";

import { useRef, useState } from "react";
import { ACCEPT, DOC_KINDS, MAX_MB, uploadDocument } from "@/lib/documents";

const field =
  "w-full rounded-md border border-line bg-white px-3 py-2 text-[14px] text-ink focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15";

/**
 * One file at a time: pick what it is, optionally which application it is for,
 * choose the file, send. `path` is the API path that receives it.
 */
export default function DocumentUpload({
  path,
  applications = [],
  onDone,
  note,
}: {
  path: string;
  applications?: { id: number; reference: string; label?: string }[];
  onDone: () => void;
  note?: string;
}) {
  const [kind, setKind] = useState("TRANSCRIPT");
  const [applicationId, setApplicationId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Choose a file to upload.");
      return;
    }
    setBusy(true);
    setError(null);
    setSent(null);
    try {
      await uploadDocument(path, file, { kind, applicationId: applicationId ? Number(applicationId) : null });
      setSent(`${file.name} was sent for review.`);
      setFile(null);
      if (input.current) input.current.value = "";
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={send} className="rounded-lg border border-line bg-white p-5" noValidate>
      <h2 className="text-[16px] font-semibold text-navy">Upload a document</h2>
      <p className="mt-1 text-[13px] text-ink-muted">
        {note ?? "PDF, Word, JPG or PNG, up to 10 MB. A counsellor checks each one and you will see the result here."}
      </p>
      <div className={`mt-4 grid gap-3 ${applications.length ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        <label className="block text-[13px] font-semibold text-navy">
          What it is
          <select value={kind} onChange={(e) => setKind(e.target.value)} className={`${field} mt-1`}>
            {Object.entries(DOC_KINDS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </label>
        {applications.length > 0 && (
          <label className="block text-[13px] font-semibold text-navy">
            For
            <select value={applicationId} onChange={(e) => setApplicationId(e.target.value)} className={`${field} mt-1`}>
              <option value="">All applications</option>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>{a.label ? `${a.reference}: ${a.label}` : a.reference}</option>
              ))}
            </select>
          </label>
        )}
        <label className="block text-[13px] font-semibold text-navy">
          File
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setError(null);
              setSent(null);
            }}
            className="mt-1 block w-full text-[13px] text-ink-muted file:mr-3 file:rounded-md file:border-0 file:bg-paper file:px-3 file:py-2 file:text-[13px] file:font-semibold file:text-navy"
          />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy || !file} className="rounded-md bg-brand px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-50">
          {busy ? "Uploading…" : "Upload"}
        </button>
        {file && !busy && <span className="text-[13px] text-ink-muted">{file.name} · {(file.size / 1048576).toFixed(1)} MB{file.size > MAX_MB * 1048576 ? " (too large)" : ""}</span>}
        {sent && <span role="status" className="text-[13px] font-semibold text-[#1C7C54]">{sent}</span>}
      </div>
      {error && <p role="alert" className="mt-3 text-[13px] font-semibold text-brand">{error}</p>}
    </form>
  );
}
