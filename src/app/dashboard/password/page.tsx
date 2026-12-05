"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/auth-client";
import { Alert, Field, inputClass } from "@/components/form";
import { PageHeading } from "@/components/dashboard/DashboardShell";

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(null);
    if (newPassword !== confirm) {
      setError("The two new passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const d = await api<{ message: string }>("/change-password", {
        method: "POST",
        body: { currentPassword, newPassword },
        auth: true,
      });
      setDone(d.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirm("");
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading title="Change password" intro="Pick a password you do not use anywhere else." />

      <form onSubmit={onSubmit} className="mt-8 max-w-md space-y-4" noValidate>
        {error && <Alert kind="error">{error}</Alert>}
        {done && <Alert kind="success">{done}</Alert>}

        <Field label="Current password">
          <input type="password" autoComplete="current-password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputClass} />
        </Field>

        <Field label="New password" hint="At least 8 characters, with letters and numbers.">
          <input type="password" autoComplete="new-password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Confirm new password">
          <input type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
        </Field>

        <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
          {busy ? "Saving…" : "Change password"}
        </button>
      </form>
    </>
  );
}
