"use client";

import { useEffect, useMemo, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { PageHead } from "@/components/admin/ui";
import { SITE_TEXT, DEFAULT_TEXT } from "@/lib/site-text";

type Row = { key: string; value: string; updatedByName: string | null; updatedAt: string };

export default function ContentPage() {
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [meta, setMeta] = useState<Record<string, Row>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    let live = true;
    adminApi<{ items: Row[] }>("/site-text")
      .then((r) => {
        if (!live) return;
        const map: Record<string, string> = {};
        const m: Record<string, Row> = {};
        for (const row of r.items) {
          map[row.key] = row.value;
          m[row.key] = row;
        }
        setSaved(map);
        setDraft(map);
        setMeta(m);
      })
      .catch((e: Error) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, []);

  // What the page shows today: the override if there is one, else the default.
  const shown = (key: string) => (draft[key] ?? "").trim() === "" ? DEFAULT_TEXT[key] : draft[key];
  const isChanged = (key: string) => (draft[key] ?? "") !== (saved[key] ?? "");
  const isCustom = (key: string) => (saved[key] ?? "").trim() !== "";

  const changedKeys = useMemo(
    () => SITE_TEXT.flatMap((g) => g.fields.map((f) => f.key)).filter(isChanged),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft, saved],
  );

  const groups = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return SITE_TEXT;
    return SITE_TEXT.map((g) => ({
      ...g,
      fields: g.fields.filter(
        (f) =>
          g.group.toLowerCase().includes(q) ||
          f.label.toLowerCase().includes(q) ||
          f.key.toLowerCase().includes(q) ||
          (shown(f.key) || "").toLowerCase().includes(q),
      ),
    })).filter((g) => g.fields.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, draft, saved]);

  const save = async () => {
    setBusy(true);
    setNote(null);
    setError(null);
    try {
      const entries: Record<string, string> = {};
      for (const key of changedKeys) entries[key] = draft[key] ?? "";
      const r = await adminApi<{ saved: number; reset: number }>("/site-text", {
        method: "PUT",
        body: { entries },
      });
      const next = { ...saved };
      for (const [k, v] of Object.entries(entries)) {
        if (v.trim() === "") delete next[k];
        else next[k] = v;
      }
      setSaved(next);
      setDraft(next);
      setNote(
        `${r.saved} change${r.saved === 1 ? "" : "s"} saved` +
          (r.reset > 0 ? `, ${r.reset} returned to the default` : "") +
          ". The site picks this up within a minute.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead
        title="Website text"
        intro="Edit the wording on the public site. Clear a box to put the original wording back."
      />

      {loading ? (
        <p className="text-sm text-ink-muted">Loading…</p>
      ) : (
        <>
          <div className="sticky top-0 z-10 -mx-1 mb-6 flex flex-wrap items-center gap-3 bg-white/95 px-1 py-3 backdrop-blur">
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search the text…"
              className="h-10 w-64 rounded-md border border-line px-3 text-sm outline-none focus:border-brand"
            />
            <button onClick={save} disabled={busy || changedKeys.length === 0} className="btn-primary disabled:opacity-40">
              {busy ? "Saving…" : changedKeys.length === 0 ? "No changes" : `Save ${changedKeys.length} change${changedKeys.length === 1 ? "" : "s"}`}
            </button>
            {changedKeys.length > 0 && !busy && (
              <button onClick={() => setDraft(saved)} className="btn-ghost">Discard</button>
            )}
            {note && <span className="text-sm text-navy">{note}</span>}
            {error && <span className="text-sm text-brand">{error}</span>}
          </div>

          {groups.length === 0 && <p className="text-sm text-ink-muted">Nothing matches that search.</p>}

          <div className="space-y-10 pb-20">
            {groups.map((g) => (
              <section key={g.group}>
                <h2 className="font-display text-lg font-semibold text-navy">{g.group}</h2>
                <div className="mt-4 space-y-5">
                  {g.fields.map((f) => {
                    const value = shown(f.key) ?? "";
                    const changed = isChanged(f.key);
                    const custom = isCustom(f.key);
                    return (
                      <div key={f.key} className="rounded-lg border border-line bg-white p-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <label htmlFor={f.key} className="text-[13px] font-semibold text-navy">
                            {f.label}
                          </label>
                          <span className="flex items-center gap-3 text-[11px] text-ink-soft">
                            {custom && !changed && (
                              <span title={meta[f.key]?.updatedByName || undefined}>edited</span>
                            )}
                            {changed && <span className="font-semibold text-brand">unsaved</span>}
                            <code>{f.key}</code>
                          </span>
                        </div>

                        {f.multiline ? (
                          <textarea
                            id={f.key}
                            rows={3}
                            value={value}
                            onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                            className="mt-2 w-full rounded-md border border-line p-3 text-sm leading-relaxed outline-none focus:border-brand"
                          />
                        ) : (
                          <input
                            id={f.key}
                            value={value}
                            onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                            className="mt-2 h-10 w-full rounded-md border border-line px-3 text-sm outline-none focus:border-brand"
                          />
                        )}

                        {custom && (
                          <button
                            onClick={() => setDraft({ ...draft, [f.key]: "" })}
                            className="mt-2 text-[12px] font-semibold text-ink-muted underline underline-offset-4 hover:text-navy"
                          >
                            Put the original wording back
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
