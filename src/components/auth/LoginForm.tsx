"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/auth-client";
import { Alert, Field, inputClass } from "@/components/form";

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showResend, setShowResend] = useState(false);
  const [busy, setBusy] = useState(false);

  const justVerified = params.get("verified") === "1";
  const justReset = params.get("reset") === "1";
  const next = params.get("next");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setShowResend(false);
    setBusy(true);
    try {
      const account = await login(email, password);
      const isStaff = account.role === "ADMIN" || account.role === "COUNSELLOR";
      router.push(next || (isStaff ? "/admin" : "/dashboard"));
    } catch (err) {
      const e2 = err as ApiError;
      setError(e2.message);
      if (e2.needsVerification) setShowResend(true);
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setError(null);
    try {
      const d = await api<{ message: string }>("/resend-verification", { method: "POST", body: { email } });
      setNotice(d.message);
      setShowResend(false);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {justVerified && <div className="mb-5"><Alert kind="success">Your email is confirmed. Log in below.</Alert></div>}
      {justReset && <div className="mb-5"><Alert kind="success">Your password is changed. Log in with the new one.</Alert></div>}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert kind="error">{error}</Alert>}
        {notice && <Alert kind="success">{notice}</Alert>}

        <Field label="Email">
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field label="Password">
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>

        <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
          {busy ? "Logging in…" : "Log in"}
        </button>

        {showResend && (
          <button type="button" onClick={resend} disabled={busy} className="btn-outline w-full">
            Send me a new confirmation link
          </button>
        )}

        <p className="text-center">
          <Link href="/forgot-password" className="text-[14px] text-ink-muted underline decoration-line underline-offset-4 hover:text-brand">
            Forgot your password?
          </Link>
        </p>
      </form>
    </>
  );
}
