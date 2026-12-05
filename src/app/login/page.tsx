import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import LoginForm from "@/components/auth/LoginForm";
import { AuthShell } from "@/components/form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthShell
      title="Log in"
      intro="Track your applications, upload documents and pick up where you left off."
      footer={
        <>
          New here?{" "}
          <Link href="/register" className="font-semibold text-navy underline decoration-brand decoration-2 underline-offset-4 hover:text-brand">
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<p className="text-[15px] text-ink-muted">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
