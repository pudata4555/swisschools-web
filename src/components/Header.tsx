"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";

type Child = { href: string; label: string };
type NavItem = { label: string; href?: string; children?: Child[] };

/** Three top-level menus, as on applyboard.com. */
const NAV: NavItem[] = [
  { label: "Universities", href: "/universities" },
  {
    label: "Students",
    children: [
      { href: "/scholarships", label: "Scholarships" },
      { href: "/tools", label: "Tools" },
      { href: "/guides", label: "Guides" },
    ],
  },
  {
    label: "Partners",
    children: [
      { href: "/partners", label: "Partners" },
      { href: "/institutions", label: "Institutions" },
    ],
  },
];

function Mark({ dark = false }: { dark?: boolean }) {
  const body = dark ? "#092759" : "#F1F1F1";
  return (
    <svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
      <path d="M16 7l10 4.5L16 16 6 11.5 16 7z" fill={body} />
      <path d="M14.7 10.1h2.6v1.3h1.3v2.6h-1.3v1.3h-2.6v-1.3h-1.3v-2.6h1.3v-1.3z" fill="#E30510" />
      <path d="M8 16.6v3.1c0 1.9 3.6 3.4 8 3.4s8-1.5 8-3.4v-3.1l-8 3.6-8-3.6z" fill={body} opacity=".55" />
    </svg>
  );
}

/** Desktop nav. `dark` renders it for the glass bar over the hero. */
function DesktopNav({ dark }: { dark: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => setOpen(null), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const enter = (label: string) => {
    window.clearTimeout(closeTimer.current);
    setOpen(label);
  };
  const leave = () => {
    closeTimer.current = window.setTimeout(() => setOpen(null), 120);
  };

  const topClass = dark
    ? "text-white/85 hover:text-white"
    : "text-ink-muted hover:text-navy";
  const activeClass = dark ? "text-white" : "text-navy";

  const isActive = (item: NavItem) =>
    item.href
      ? pathname.startsWith(item.href)
      : (item.children || []).some((c) => pathname.startsWith(c.href.split("#")[0]));

  return (
    <ul className={dark ? "flex items-center gap-2 text-[11.5px]" : "flex items-center gap-1 text-sm font-medium"}>
      {NAV.map((item, i) => {
        const active = isActive(item);
        const shown = open === item.label;
        return (
          <li
            key={item.label}
            className="relative"
            onMouseEnter={() => item.children && enter(item.label)}
            onMouseLeave={() => item.children && leave()}
          >
            {dark && i > 0 && <em className="not-italic pr-2 text-[9px] text-white/40">•</em>}

            {item.href ? (
              <Link href={item.href} className={`${dark ? "px-0" : "px-3.5 py-2"} ${active ? activeClass : topClass} transition-colors`}>
                {item.label}
              </Link>
            ) : (
              <button
                type="button"
                aria-expanded={shown}
                onClick={() => setOpen(shown ? null : item.label)}
                className={`inline-flex items-center gap-1.5 ${dark ? "px-0" : "px-3.5 py-2"} ${active ? activeClass : topClass} transition-colors`}
              >
                {item.label}
                <span aria-hidden="true" className={`text-[9px] transition-transform ${shown ? "rotate-180" : ""}`}>▾</span>
              </button>
            )}

            {item.children && shown && (
              <div
                className={`absolute left-0 top-full z-50 mt-3 min-w-[13rem] overflow-hidden rounded-xl border p-1.5 shadow-hover ${
                  dark ? "border-white/15 bg-[#061A3D]/95 backdrop-blur" : "border-line bg-white"
                }`}
              >
                {item.children.map((c) => (
                  <Link
                    key={c.href}
                    href={c.href}
                    onClick={() => setOpen(null)}
                    className={`block rounded-lg px-3 py-2 text-[13px] transition-colors ${
                      dark ? "text-white/85 hover:bg-white/10 hover:text-white" : "text-ink-muted hover:bg-paper hover:text-navy"
                    }`}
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
  );
}

function MobileNav({ dark, onNavigate }: { dark: boolean; onNavigate: () => void }) {
  const link = dark
    ? "block rounded-lg px-3 py-2.5 text-sm text-white/85 hover:bg-white/10"
    : "block rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-paper";
  const group = dark ? "px-3 pt-3 text-[11px] uppercase tracking-wide text-white/45" : "px-3 pt-3 text-[11px] uppercase tracking-wide text-ink-soft";

  return (
    <>
      {NAV.map((item) =>
        item.href ? (
          <Link key={item.label} href={item.href} onClick={onNavigate} className={link}>
            {item.label}
          </Link>
        ) : (
          <div key={item.label}>
            <p className={group}>{item.label}</p>
            {item.children!.map((c) => (
              <Link key={c.href} href={c.href} onClick={onNavigate} className={link}>
                {c.label}
              </Link>
            ))}
          </div>
        )
      )}
    </>
  );
}

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { student } = useAuth();
  const home = pathname === "/";

  useEffect(() => setOpen(false), [pathname]);

  // On the home page the bar floats over the hero, then turns solid once the
  // hero has passed — white-on-white would be unreadable otherwise.
  useEffect(() => {
    if (!home) return;
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight - 90);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [home]);

  const account = student
    ? student.role === "ADMIN" || student.role === "COUNSELLOR"
      ? { href: "/admin", label: "Admin" }
      : { href: "/dashboard", label: "My dashboard" }
    : { href: "/login", label: "Log in" };

  if (home && !scrolled) {
    return (
      <header className="fixed inset-x-0 top-0 z-50 py-[1.15rem]">
        <div className="wrap flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 text-[15px] tracking-[-.01em] text-white">
            <Mark />
            <span>SwisSchools</span>
          </Link>

          <nav aria-label="Main" className="ml-auto hidden rounded-full border border-white/15 bg-white/10 px-[1.1rem] py-2 backdrop-blur lg:block">
            <DesktopNav dark />
          </nav>

          <Link href={account.href} className="ml-auto hidden text-[11.5px] text-white/85 hover:text-white lg:ml-0 lg:block">
            {account.label}
          </Link>
          <Link href="/contact" className="pill pill-glass ml-auto lg:ml-0">
            Book Consultation <i>↗</i>
          </Link>

          <button
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/30 text-white lg:hidden"
          >
            <span className="text-xl">{open ? "✕" : "☰"}</span>
          </button>
        </div>

        {open && (
          <nav aria-label="Main" className="wrap mt-3 rounded-xl border border-white/15 bg-[#061A3D]/95 p-3 backdrop-blur lg:hidden">
            <MobileNav dark onNavigate={() => setOpen(false)} />
            <div className="mt-3 px-1">
              <Link href={account.href} onClick={() => setOpen(false)} className="pill pill-glass w-full justify-center">
                {account.label}
              </Link>
            </div>
          </nav>
        )}
      </header>
    );
  }

  return (
    <header className={`${home ? "fixed inset-x-0 top-0" : "sticky top-0"} z-50 border-b border-line bg-white/95 backdrop-blur`}>
      {!home && (
        <div className="hidden bg-navy text-white sm:block">
          <div className="container-x flex h-9 items-center justify-between text-xs">
            <span>Study in Switzerland — guidance for international students</span>
            <div className="flex items-center gap-4">
              <a href="tel:+41783336264" className="hover:text-brand-100">+41 78 333 62 64</a>
              <a href="mailto:contact@swisschools.com" className="hover:text-brand-100">contact@swisschools.com</a>
            </div>
          </div>
        </div>
      )}

      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <Link href="/" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="SwisSchools — Study in Switzerland" className="h-9 w-auto sm:h-10" />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <DesktopNav dark={false} />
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
            <MobileNav dark={false} onNavigate={() => setOpen(false)} />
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
