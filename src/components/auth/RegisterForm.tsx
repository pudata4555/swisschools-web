"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/auth-client";
import { Alert, Field, inputClass } from "@/components/form";

const COUNTRIES = ["India", "Nepal", "Sri Lanka", "Bangladesh", "Pakistan", "Bhutan", "Other"];

export default function RegisterForm() {
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", country: "India", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const d = await api<{ message: string }>("/register", { method: "POST", body: form });
      setDone(d.message);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-5">
        <Alert kind="success">{done}</Alert>
        <p className="text-[15px] leading-relaxed text-ink-muted">
          We sent a link to <strong className="font-semibold text-navy">{form.email}</strong>. Open it to confirm your
          account, then log in. The link works for 24 hours.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && <Alert kind="error">{error}</Alert>}

      <Field label="Full name">
        <input type="text" autoComplete="name" required value={form.fullName} onChange={set("fullName")} className={inputClass} />
      </Field>

      <Field label="Email">
        <input type="email" autoComplete="email" required value={form.email} onChange={set("email")} className={inputClass} />
      </Field>

      <Field label="Phone" hint="With country code, so a counsellor can reach you on WhatsApp.">
        <input type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} className={inputClass} placeholder="+91 ..." />
      </Field>

      <Field label="Country">
        <select value={form.country} onChange={set("country")} className={inputClass}>
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </Field>

      <Field label="Password" hint="At least 8 characters, with letters and numbers.">
        <input type="password" autoComplete="new-password" required value={form.password} onChange={set("password")} className={inputClass} />
      </Field>

      <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
        {busy ? "Creating your account…" : "Create account"}
      </button>
    </form>
  );
}
