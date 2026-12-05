import type { Metadata } from "next";
import { Suspense } from "react";
import VerifyPanel from "@/components/auth/VerifyPanel";
import { AuthShell } from "@/components/form";

export const metadata: Metadata = { title: "Confirm your email" };

export default function VerifyPage() {
  return (
    <AuthShell title="Confirm your email">
      <Suspense fallback={<p className="text-[15px] text-ink-muted">Confirming your email…</p>}>
        <VerifyPanel />
      </Suspense>
    </AuthShell>
  );
}
