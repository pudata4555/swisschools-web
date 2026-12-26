"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { homeFor, type Role } from "@/lib/roles";
import { apiFetch } from "@/lib/auth-client";

/** Authenticated calls to a portal's API (/api/partner, /api/institution). */
export const portalApi = <T = unknown>(base: string, path: string, options: { method?: string; body?: unknown } = {}) =>
  apiFetch<T>(`/api/${base}${path}`, { ...options, auth: true });

export default function PortalShell({
  role,
  title,
  menu,
  children,
}: {
  role: Role;
  title: string;
  menu: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  const { student: account, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!account) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (account.role !== role) router.replace(homeFor(account.role));
  }, [loading, account, role, router, pathname]);

  if (loading || !account || account.role !== role) {
    return <div className="container-x py-24 text-[15px] text-ink-muted">Checking your access…</div>;
  }

  return (
    <div className="border-t border-line bg-paper">
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[212px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="border-b border-line pb-4">
            <p className="text-[11px] font-semibold tracking-wide text-brand">{title}</p>
            <p className="mt-1 font-display text-[15px] font-semibold leading-snug text-navy">{account.fullName}</p>
          </div>
          <nav className="mt-4">
            <ul className="space-y-0.5">
              {menu.map((item) => {
                const base = menu[0].href;
                const active = item.href === base ? pathname === base : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`block border-l-2 py-2 pl-3 text-[14px] ${active ? "border-brand bg-white font-semibold text-navy" : "border-transparent text-ink-muted hover:border-line hover:text-navy"}`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <button type="button" onClick={() => { logout(); router.push("/"); }} className="mt-5 border-l-2 border-transparent py-2 pl-3 text-[14px] text-ink-muted hover:text-brand">
            Log out
          </button>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
