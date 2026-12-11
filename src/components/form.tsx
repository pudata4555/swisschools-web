"use client";

/** Shared form pieces for the auth and dashboard screens. */

export const inputClass =
  "w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink outline-none transition-colors placeholder:text-ink-soft focus:border-brand";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-navy">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[12px] text-ink-soft">{hint}</span>}
    </label>
  );
}

export function Alert({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  const styles =
    kind === "error"
      ? "border-brand/30 bg-brand/[0.06] text-brand-700"
      : "border-navy/20 bg-navy/[0.04] text-navy";
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`rounded-md border px-3.5 py-3 text-[14px] leading-relaxed ${styles}`}>
      {children}
    </p>
  );
}

export function AuthShell({
  title,
  intro,
  children,
  footer,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="container-x py-16 lg:py-24">
      <div className="mx-auto w-full max-w-[26rem]">
        <span className="rule" />
        <h1 className="mt-5 font-display text-3xl font-light italic text-navy">{title}</h1>
        {intro && <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">{intro}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-6 text-[14px] text-ink-muted">{footer}</div>}
      </div>
    </section>
  );
}
