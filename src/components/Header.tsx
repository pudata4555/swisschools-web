"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";

type Child = { href: string; label: string };
type NavItem = { label: string; href?: string; children?: Child[] };

/** Three top-level menus. Students is a page of its own rather than a
 *  dropdown; Partners keeps one. */
const NAV: NavItem[] = [
  { label: "Universities", href: "/universities" },
  { label: "Students", href: "/students" },
  {
    label: "Partners",
    children: [
      { href: "/partners", label: "Partners" },
      { href: "/institutions", label: "Institutions" },
    ],
  },
];

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const { student } = useAuth();

  useEffect(() => {
    setOpen(false);
    setMenu(null);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const account = student
    ? student.role === "ADMIN" || student.role === "COUNSELLOR"
      ? { href: "/admin", label: "Admin" }
      : { href: "/dashboard", label: "My dashboard" }
    : { href: "/login", label: "Log in" };

  const isActive = (item: NavItem) =>
    item.href
      ? pathname.startsWith(item.href)
      : (item.children || []).some((c) => pathname.startsWith(c.href));

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur">
      <div className="hidden bg-navy text-white sm:block">
        <div className="container-x flex h-9 items-center justify-between text-xs">
          <span>Study in Switzerland — guidance for international students</span>
          <div className="flex items-center gap-4">
            <a href="tel:+41783336264" className="hover:text-brand-100">+41 78 333 62 64</a>
            <a href="mailto:contact@swisschools.com" className="hover:text-brand-100">contact@swisschools.com</a>
          </div>
        </div>
      </div>

      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <Link href="/" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="SwisSchools — Study in Switzerland" className="h-9 w-auto sm:h-10" />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1 text-sm font-medium">
            {NAV.map((item) => {
              const active = isActive(item);
              const shown = menu === item.label;
              return (
                <li
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => {
                    if (!item.children) return;
                    window.clearTimeout(closeTimer.current);
                    setMenu(item.label);
                  }}
                  onMouseLeave={() => {
                    if (!item.children) return;
                    closeTimer.current = window.setTimeout(() => setMenu(null), 120);
                  }}
                >
                  {item.href ? (
                    <Link
                      href={item.href}
                      className={`relative px-3.5 py-2 transition-colors ${
                        active
                          ? "text-navy after:absolute after:bottom-0 after:left-3.5 after:right-3.5 after:h-[2px] after:bg-brand"
                          : "text-ink-muted hover:text-navy"
                      }`}
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-expanded={shown}
                      onClick={() => setMenu(shown ? null : item.label)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 transition-colors ${
                        active ? "text-navy" : "text-ink-muted hover:text-navy"
                      }`}
                    >
                      {item.label}
                      <span aria-hidden="true" className={`text-[9px] transition-transform ${shown ? "rotate-180" : ""}`}>▾</span>
                    </button>
                  )}

                  {item.children && shown && (
                    <div className="absolute left-0 top-full z-50 mt-2 min-w-[12rem] overflow-hidden rounded-xl border border-line bg-white p-1.5 shadow-hover">
                      {item.children.map((c) => (
                        <Link
                          key={c.href}
                          href={c.href}
                          onClick={() => setMenu(null)}
                          className="block rounded-lg px-3 py-2 text-[13px] text-ink-muted transition-colors hover:bg-paper hover:text-navy"
                        >
                          {c.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link href={account.href} className="btn-ghost">{account.label}</Link>
          <Link href="/contact" className="btn-primary">Free counselling</Link>
        </div>

        <button
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="grid h-10 w-10 place-items-center rounded-lg border border-line lg:hidden"
        >
          <span className="text-xl">{open ? "✕" : "☰"}</span>
        </button>
      </div>

      {open && (
        <nav aria-label="Main" className="border-t border-line bg-white lg:hidden">
          <div className="container-x flex flex-col py-3">
            {NAV.map((item) =>
              item.href ? (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-paper"
                >
                  {item.label}
                </Link>
              ) : (
                <div key={item.label}>
                  <p className="px-3 pt-3 text-[11px] uppercase tracking-wide text-ink-soft">{item.label}</p>
                  {item.children!.map((c) => (
                    <Link
                      key={c.href}
                      href={c.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-paper"
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              )
            )}
            <div className="mt-3 flex gap-2 px-1">
              <Link href={account.href} onClick={() => setOpen(false)} className="btn-outline flex-1">
                {student ? "Dashboard" : "Log in"}
              </Link>
              <Link href="/contact" onClick={() => setOpen(false)} className="btn-primary flex-1">Counselling</Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
