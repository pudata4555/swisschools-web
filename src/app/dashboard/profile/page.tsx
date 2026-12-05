"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/auth-client";
import { Alert, Field, inputClass } from "@/components/form";
import { PageHeading } from "@/components/dashboard/DashboardShell";

const COUNTRIES = ["India", "Nepal", "Sri Lanka", "Bangladesh", "Pakistan", "Bhutan", "Other"];

export default function ProfilePage() {
  const { student, refresh } = useAuth();
  const [form, setForm] = useState({ fullName: "", phone: "", country: "" });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (student) {
      setForm({ fullName: student.fullName, phone: student.phone ?? "", country: student.country ?? "" });
    }
  }, [student]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setSaved(false);
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api("/me", { method: "PATCH", body: form, auth: true });
      await refresh();
      setSaved(true);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading title="My profile" intro="Counsellors use these details to contact you about your application." />

      <form onSubmit={onSubmit} className="mt-8 max-w-md space-y-4" noValidate>
        {error && <Alert kind="error">{error}</Alert>}
        {saved && <Alert kind="success">Your details are saved.</Alert>}

        <Field label="Full name">
          <input type="text" required value={form.fullName} onChange={set("fullName")} className={inputClass} />
        </Field>

        <Field label="Email" hint="Contact us if you need to change the email on your account.">
          <input type="email" value={student?.email ?? ""} readOnly disabled className={`${inputClass} bg-paper text-ink-muted`} />
        </Field>

        <Field label="Phone" hint="With country code.">
          <input type="tel" value={form.phone} onChange={set("phone")} className={inputClass} placeholder="+91 ..." />
        </Field>

        <Field label="Country">
          <select value={form.country} onChange={set("country")} className={inputClass}>
            <option value="">Not set</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>

        <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
          {busy ? "Saving…" : "Save changes"}
        </button>
      </form>
    </>
  );
}
