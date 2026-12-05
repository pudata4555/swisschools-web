import type { Metadata } from "next";
import { Suspense } from "react";
import ResetForm from "@/components/auth/ResetForm";
import { AuthShell } from "@/components/form";

export const metadata: Metadata = { title: "Set a new password" };

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Set a new password" intro="Choose a password you have not used on this account before.">
      <Suspense fallback={<p className="text-[15px] text-ink-muted">Loading…</p>}>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
