"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { homeFor, isAdminRole, isStaff, ROLE_LABEL } from "@/lib/roles";

type Item = { href: string; label: string };

// What each staff role sees. Admins and super admins get everything.
const WORK: Item[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/applications", label: "Applications" },
  { href: "/admin/documents", label: "Documents" },
  { href: "/admin/services", label: "Service requests" },
  { href: "/admin/enquiries", label: "Leads" },
];
const PEOPLE: Item[] = [{ href: "/admin/users", label: "Users and roles" }];
const ADMIN_ONLY: { group: string; items: Item[] }[] = [
  {
    group: "Organisation",
    items: [
      { href: "/admin/branches", label: "Branches" },
      { href: "/admin/agencies", label: "Partner agencies" },
    ],
  },
  {
    group: "Catalogue",
    items: [
      { href: "/admin/universities", label: "Universities" },
      { href: "/admin/programmes", label: "Programmes" },
      { href: "/admin/approvals", label: "Approvals" },
    ],
  },
  {
    group: "Website",
    items: [
      { href: "/admin/service-pages", label: "Services" },
      { href: "/admin/providers", label: "Service providers" },
      { href: "/admin/scholarships", label: "Scholarships" },
      { href: "/admin/blogs", label: "Blogs and guides" },
      { href: "/admin/tool-rules", label: "Tool thresholds" },
      { href: "/admin/content", label: "Website text" },
    ],
  },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { student: account, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const staff = isStaff(account?.role);

  useEffect(() => {
    if (loading) return;
    if (!account) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (!staff) router.replace(homeFor(account.role));
  }, [loading, account, staff, router, pathname]);

  if (loading) {
    return <div className="container-x py-24 text-[15px] text-ink-muted">Loading…</div>;
  }
  if (!account || !staff) {
    return <div className="container-x py-24 text-[15px] text-ink-muted">Checking your access…</div>;
  }

  const admin = isAdminRole(account.role);
  const groups: { group: string | null; items: Item[] }[] = [
    { group: null, items: WORK },
    ...(admin || account.role === "BRANCH_MANAGER" ? [{ group: "People", items: PEOPLE }] : []),
    ...(admin ? ADMIN_ONLY : []),
  ];

  return (
    <div className="border-t border-line bg-paper">
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[212px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="border-b border-line pb-4">
            <p className="text-[11px] font-semibold tracking-wide text-brand">
              {ROLE_LABEL[account.role] ?? "Staff"}
            </p>
            <p className="mt-1 font-display text-[15px] font-semibold leading-snug text-navy">{account.fullName}</p>
          </div>
          <nav className="mt-4 space-y-4">
            {groups.map((g) => (
              <div key={g.group ?? "work"}>
                {g.group && <p className="mb-1 pl-3 text-[11px] font-semibold text-ink-muted">{g.group}</p>}
                <ul className="space-y-0.5">
                  {g.items.map((item) => {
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
              </div>
            ))}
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
