"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

const MENU = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/applications", label: "Applications" },
  { href: "/admin/documents", label: "Documents" },
  { href: "/admin/services", label: "Service requests" },
  { href: "/admin/enquiries", label: "Leads" },
];

const ADMIN_MENU = [
  { href: "/admin/universities", label: "Universities" },
  { href: "/admin/programmes", label: "Programmes" },
  { href: "/admin/content", label: "Website text" },
  { href: "/admin/staff", label: "Staff" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { student: account, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isStaff = account?.role === "ADMIN" || account?.role === "COUNSELLOR";

  useEffect(() => {
    if (loading) return;
    if (!account) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (!isStaff) router.replace("/dashboard");
  }, [loading, account, isStaff, router, pathname]);

  if (loading) {
    return <div className="container-x py-24 text-[15px] text-ink-muted">Loading…</div>;
  }
  if (!account || !isStaff) {
    return <div className="container-x py-24 text-[15px] text-ink-muted">Checking your access…</div>;
  }

  const items = account.role === "ADMIN" ? [...MENU, ...ADMIN_MENU] : MENU;

  return (
    <div className="border-t border-line bg-paper">
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[212px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="border-b border-line pb-4">
            <p className="text-[11px] font-semibold tracking-wide text-brand">
              {account.role === "ADMIN" ? "Admin" : "Counsellor"}
            </p>
            <p className="mt-1 font-display text-[15px] font-semibold leading-snug text-navy">{account.fullName}</p>
          </div>
          <nav className="mt-4">
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = item.href === "/admin" ? pathname === item.href : pathname.startsWith(item.href);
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
            className="mt-5 border-l-2 border-transparent py-2 pl-3 text-[14px] text-ink-muted hover:text-brand"
          >
            Log out
          </button>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
