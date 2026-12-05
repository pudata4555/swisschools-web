import type { Metadata } from "next";
import Link from "next/link";
import ForgotForm from "@/components/auth/ForgotForm";
import { AuthShell } from "@/components/form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      intro="Enter the email you signed up with and we will send you a link to choose a new password."
      footer={
        <Link href="/login" className="font-semibold text-navy underline decoration-brand decoration-2 underline-offset-4 hover:text-brand">
          Back to log in
        </Link>
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}
