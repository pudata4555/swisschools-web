"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, ApiError } from "@/lib/auth-client";
import { Alert } from "@/components/form";

export default function VerifyPanel() {
  const token = useSearchParams().get("token") || "";
  const [state, setState] = useState<"working" | "ok" | "failed">("working");
  const [message, setMessage] = useState("");
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    if (!token) {
      setState("failed");
      setMessage("This link is incomplete. Ask for a new confirmation email from the login page.");
      return;
    }
    api<{ message: string }>("/verify", { method: "POST", body: { token } })
      .then((d) => {
        setState("ok");
        setMessage(d.message);
      })
      .catch((err) => {
        setState("failed");
        setMessage((err as ApiError).message);
      });
  }, [token]);

  if (state === "working") {
    return <p className="text-[15px] text-ink-muted">Confirming your email…</p>;
  }

  return (
    <div className="space-y-5">
      <Alert kind={state === "ok" ? "success" : "error"}>{message}</Alert>
      <Link href={state === "ok" ? "/login?verified=1" : "/login"} className="btn-primary w-full">
        Go to log in
      </Link>
    </div>
  );
}
