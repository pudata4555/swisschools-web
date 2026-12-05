import type { Metadata } from "next";
import Link from "next/link";
import RegisterForm from "@/components/auth/RegisterForm";
import { AuthShell } from "@/components/form";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      intro="One account for your shortlist, applications, documents and counselling sessions."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-navy underline decoration-brand decoration-2 underline-offset-4 hover:text-brand">
            Log in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
