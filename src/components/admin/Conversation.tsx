"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, formatDate } from "@/lib/admin-api";
import { controlClass } from "@/components/admin/ui";

export type Channel = "EMAIL" | "WHATSAPP" | "CALL" | "SMS" | "NOTE";

const CHANNELS: { value: Channel; label: string; hint: string }[] = [
  { value: "EMAIL", label: "Email", hint: "Sent from here and recorded" },
  { value: "WHATSAPP", label: "WhatsApp", hint: "Recorded only — send it in WhatsApp" },
  { value: "CALL", label: "Call", hint: "What was said on the phone" },
  { value: "SMS", label: "SMS", hint: "Recorded only" },
  { value: "NOTE", label: "Internal note", hint: "Not sent to anyone" },
];

type Message = {
  id: number;
  channel: Channel;
  direction: "OUT" | "IN";
  subject: string | null;
  body: string;
  failed: boolean;
  failReason: string | null;
  createdAt: string;
  sentBy: { id: number; fullName: string } | null;
};

type Template = { id: number; name: string; channel: Channel; subject: string | null; body: string };

/**
 * The conversation with one person, whether they are still a lead or already a
 * student. Email goes out from here; the other channels are recorded after the
 * fact, because that is how they actually happen.
 */
export default function Conversation({
  studentId,
  enquiryId,
}: {
  studentId?: number;
  enquiryId?: number;
}) {
  const scope = studentId ? `studentId=${studentId}` : `enquiryId=${enquiryId}`;
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [channel, setChannel] = useState<Channel>("EMAIL");
  const [direction, setDirection] = useState<"OUT" | "IN">("OUT");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const load = useCallback(() => {
    adminApi<{ messages: Message[] }>(`/messages?${scope}`)
      .then((d) => setMessages(d.messages))
      .catch((err) => setError((err as Error).message));
  }, [scope]);

  useEffect(() => {
    load();
    adminApi<{ templates: Template[] }>("/templates")
      .then((d) => setTemplates(d.templates ?? []))
      .catch(() => setTemplates([]));
  }, [load]);

  function useTemplate(id: string) {
    const t = templates.find((x) => String(x.id) === id);
    if (!t) return;
    setChannel(t.channel);
    setSubject(t.subject ?? "");
    setBody(t.body);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setWarning(null);
    setBusy(true);
    try {
      const res = await adminApi<{ failed?: boolean; failReason?: string }>("/messages", {
        method: "POST",
        body: { studentId, enquiryId, channel, direction, subject, body },
      });
      if (res.failed) setWarning(res.failReason || "The email could not be sent, but it has been recorded.");
      setBody("");
      setSubject("");
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const current = CHANNELS.find((c) => c.value === channel);

  return (
    <section>
      <h3 className="font-display text-lg font-medium text-navy">Conversation</h3>

      <form onSubmit={send} className="mt-3 rounded-xl border border-line bg-paper p-4">
        <div className="flex flex-wrap items-center gap-2">
          {CHANNELS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setChannel(c.value)}
              className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors ${
                channel === c.value ? "bg-navy text-white" : "border border-line bg-white text-ink-muted hover:text-navy"
              }`}
            >
              {c.label}
            </button>
          ))}
          {channel !== "NOTE" && (
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value as "OUT" | "IN")}
              className={`${controlClass} text-[13px]`}
              aria-label="Direction"
            >
              <option value="OUT">We sent</option>
              <option value="IN">They sent</option>
            </select>
          )}
          {templates.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => useTemplate(e.target.value)}
              className={`${controlClass} text-[13px]`}
              aria-label="Use a template"
            >
              <option value="">Use a template…</option>
              {templates.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {current && <p className="mt-2 text-[12.5px] text-ink-soft">{current.hint}</p>}

        {channel === "EMAIL" && (
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className={`${controlClass} mt-3 w-full`}
          />
        )}

        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          required
          placeholder={
            channel === "CALL"
              ? "What was discussed, and what you agreed"
              : "Write the message. {{firstName}} and {{name}} are filled in."
          }
          className={`${controlClass} mt-3 w-full resize-y`}
        />

        {error && <p className="mt-2 text-[13.5px] text-brand">{error}</p>}
        {warning && <p className="mt-2 text-[13.5px] text-amber-700">{warning}</p>}

        <button type="submit" disabled={busy || !body.trim()} className="btn-primary mt-3 text-[13.5px] disabled:opacity-50">
          {busy ? "Saving…" : channel === "EMAIL" && direction === "OUT" ? "Send and record" : "Record"}
        </button>
      </form>

      {messages === null && <p className="mt-4 text-[13.5px] text-ink-soft">Loading…</p>}
      {messages && messages.length === 0 && (
        <p className="mt-4 text-[13.5px] text-ink-soft">Nothing recorded yet.</p>
      )}

      {messages && messages.length > 0 && (
        <ul className="mt-4 space-y-3">
          {messages.map((m) => (
            <li
              key={m.id}
              className={`rounded-xl border p-3.5 ${
                m.direction === "IN" ? "border-line bg-white" : "border-navy/15 bg-navy/[0.03]"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2.5 text-[12.5px]">
                <span className="rounded-full bg-paper px-2 py-0.5 font-medium text-ink-muted">
                  {CHANNELS.find((c) => c.value === m.channel)?.label ?? m.channel}
                </span>
                <span className="text-ink-soft">{m.direction === "IN" ? "Received" : "Sent"}</span>
                <span className="text-ink-soft">{formatDate(m.createdAt)}</span>
                {m.sentBy && <span className="text-ink-soft">· {m.sentBy.fullName}</span>}
                {m.failed && <span className="font-medium text-brand">Not delivered</span>}
              </div>
              {m.subject && <p className="mt-1.5 font-medium text-navy">{m.subject}</p>}
              <p className="mt-1 whitespace-pre-wrap text-[14px] leading-relaxed text-ink">{m.body}</p>
              {m.failed && m.failReason && (
                <p className="mt-1.5 text-[12.5px] text-brand">{m.failReason}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
