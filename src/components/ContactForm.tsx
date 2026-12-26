"use client";

import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/auth-client";
import { Alert, Field, inputClass } from "@/components/form";

const COUNTRIES = ["India", "Nepal", "Sri Lanka", "Bangladesh", "Pakistan", "Bhutan", "Other"];

export default function ContactForm({ source = "contact" }: { source?: "contact" | "callback" | "counselling" }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", city: "", country: "India", message: "" });
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const d = await apiFetch<{ message: string }>("/api/enquiries", {
        method: "POST",
        body: { ...form, source },
      });
      setSent(d.message);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="border-l-4 border-brand bg-white py-6 pl-6">
        <h3 className="font-display text-lg font-light italic text-navy">Thank you, {form.name.split(" ")[0] || "there"}.</h3>
        <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-muted">{sent}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="panel space-y-4 p-6" noValidate>
      {error && <Alert kind="error">{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <input type="text" required autoComplete="name" value={form.name} onChange={set("name")} className={inputClass} />
        </Field>
        <Field label="Email">
          <input type="email" required autoComplete="email" value={form.email} onChange={set("email")} className={inputClass} />
        </Field>
      </div>

      <Field label="Phone or WhatsApp" hint="With country code.">
        <input type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} placeholder="+91 ..." className={inputClass} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="City" hint="So the counsellor nearest you picks it up.">
          <input type="text" autoComplete="address-level2" value={form.city} onChange={set("city")} placeholder="e.g. Pune" className={inputClass} />
        </Field>
        <Field label="Country">
          <select value={form.country} onChange={set("country")} className={inputClass}>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="How can we help?">
        <textarea
          value={form.message}
          onChange={set("message")}
          rows={5}
          placeholder="What you want to study, your marks, and when you plan to start."
          className={inputClass}
        />
      </Field>

      <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
        {busy ? "Sending…" : "Request free counselling"}
      </button>
      <p className="text-center text-[12px] text-ink-soft">
        By sending this you agree to be contacted about your enquiry.
      </p>
    </form>
  );
}
