"use client";

import { homeFor } from "@/lib/roles";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

export const STUDENT_MENU = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/applications", label: "My applications" },
  { href: "/dashboard/shortlist", label: "My shortlist" },
  { href: "/dashboard/documents", label: "Documents" },
  { href: "/dashboard/tasks", label: "Tasks and follow-ups" },
  { href: "/dashboard/services", label: "Service requests" },
  { href: "/dashboard/loans", label: "Education loans" },
  { href: "/dashboard/profile", label: "My profile" },
  { href: "/dashboard/password", label: "Change password" },
];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const { student, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !student) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (!loading && student && student.role !== "STUDENT") {
      router.replace(homeFor(student.role));
    }
  }, [loading, student, router, pathname]);

  if (loading) {
    return (
      <div className="container-x py-24">
        <p className="text-[15px] text-ink-muted">Loading your dashboard…</p>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="container-x py-24">
        <p className="text-[15px] text-ink-muted">Taking you to the login page…</p>
      </div>
    );
  }

  return (
    <div className="border-t border-line bg-paper">
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[232px_minmax(0,1fr)] lg:py-14">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="border-b border-line pb-5">
            <p className="font-display text-[15px] font-semibold leading-snug text-navy">{student.fullName}</p>
            <p className="mt-0.5 break-words text-[13px] text-ink-muted">{student.email}</p>
          </div>
          <nav className="mt-5">
            <ul className="space-y-0.5">
              {STUDENT_MENU.map((item) => {
                const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`block border-l-2 py-2 pl-3 text-[14px] transition-colors ${
                        active
                          ? "border-brand bg-white font-semibold text-navy"
                          : "border-transparent text-ink-muted hover:border-line hover:text-navy"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="mt-6 border-l-2 border-transparent py-2 pl-3 text-[14px] text-ink-muted hover:text-brand"
          >
            Log out
          </button>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export function PageHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="border-b border-line pb-6">
      <h1 className="font-display text-2xl font-bold text-navy sm:text-3xl">{title}</h1>
      {intro && <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-muted">{intro}</p>}
    </div>
  );
}

/** Used where the screen is built but its data is not in the API yet. */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="mt-8 rounded-lg border border-dashed border-line bg-white px-6 py-12 text-center">
      <p className="font-display text-lg font-semibold text-navy">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-ink-muted">{body}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
