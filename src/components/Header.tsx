"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { SERVICES } from "@/lib/services";

type Child = { href: string; label: string; note?: string };
type NavItem = { label: string; href?: string; children?: Child[]; columns?: { heading: string; items: Child[] }[] };

/** Three top-level menus. Students stays a page of its own and also opens a
 *  menu of the services, so the services are reachable from anywhere rather
 *  than only by landing on /students first. */
const NAV: NavItem[] = [
  { label: "Universities", href: "/universities" },
  {
    label: "Students",
    href: "/students",
    columns: [
      {
        heading: "Services",
        items: SERVICES.map((s) => ({
          href: `/services/${s.slug}`,
          label: s.title,
          note: s.tagline,
        })),
      },
      {
        heading: "Find and plan",
        items: [
          { href: "/students", label: "Studying in Switzerland", note: "The six steps, start to finish" },
          { href: "/courses", label: "Course finder", note: "Filter by subject, level and budget" },
          { href: "/scholarships", label: "Scholarships", note: "What exists and who can apply" },
          { href: "/tools", label: "Tools", note: "Costs in CHF and INR, score converters" },
          { href: "/guides", label: "Guides", note: "Visa, permits and working while studying" },
          { href: "/services", label: "All services", note: "Everything we help with" },
        ],
      },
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

/** Shared nav. `dark` is the version that sits on the hero video. */
function NavList({ dark }: { dark: boolean }) {
  const pathname = usePathname();
  const [menu, setMenu] = useState<string | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => setMenu(null), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const rest = dark ? "text-white/85 hover:text-white" : "text-ink-muted hover:text-navy";
  const on = dark ? "text-white" : "text-navy";
  const hasMenu = (item: NavItem) => Boolean(item.children || item.columns);
  const isActive = (item: NavItem) =>
    (item.href && pathname.startsWith(item.href)) ||
    (item.children || []).some((c) => pathname.startsWith(c.href)) ||
    (item.columns || []).some((col) => col.items.some((c) => c.href !== "/students" && pathname.startsWith(c.href)));

  return (
    <ul className="flex items-center gap-1.5 text-[15.5px] font-medium">
      {NAV.map((item) => {
        const active = isActive(item);
        const shown = menu === item.label;
        return (
          <li
            key={item.label}
            className="relative"
            onMouseEnter={() => {
              if (!hasMenu(item)) return;
              window.clearTimeout(closeTimer.current);
              setMenu(item.label);
            }}
            onMouseLeave={() => {
              if (!hasMenu(item)) return;
              closeTimer.current = window.setTimeout(() => setMenu(null), 120);
            }}
          >
            {item.href ? (
              <Link
                href={item.href}
                aria-expanded={item.columns ? shown : undefined}
                className={`relative inline-flex items-center gap-1.5 px-4 py-2 transition-colors ${active ? on : rest} ${
                  active && !dark
                    ? "after:absolute after:bottom-0 after:left-4 after:right-4 after:h-[2px] after:bg-brand"
                    : ""
                }`}
              >
                {item.label}
                {item.columns && (
                  <span aria-hidden="true" className={`text-[10px] transition-transform ${shown ? "rotate-180" : ""}`}>▾</span>
                )}
              </Link>
            ) : (
              <button
                type="button"
                aria-expanded={shown}
                onClick={() => setMenu(shown ? null : item.label)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 transition-colors ${active ? on : rest}`}
              >
                {item.label}
                <span aria-hidden="true" className={`text-[10px] transition-transform ${shown ? "rotate-180" : ""}`}>▾</span>
              </button>
            )}

            {item.columns && shown && (
              <div
                className={`absolute left-1/2 top-full z-50 mt-2 w-[min(46rem,92vw)] -translate-x-1/2 overflow-hidden rounded-2xl border shadow-hover ${
                  dark ? "border-white/15 bg-black/80 backdrop-blur" : "border-line bg-white"
                }`}
              >
                <div className="grid gap-x-6 p-4 sm:grid-cols-2">
                  {item.columns.map((col) => (
                    <div key={col.heading}>
                      <p className={`px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${dark ? "text-white/45" : "text-ink-soft"}`}>
                        {col.heading}
                      </p>
                      {col.items.map((c) => (
                        <Link
                          key={c.href}
                          href={c.href}
                          onClick={() => setMenu(null)}
                          className={`block rounded-lg px-3 py-2 transition-colors ${
                            dark ? "hover:bg-white/10" : "hover:bg-paper"
                          }`}
                        >
                          <span className={`block text-[14.5px] font-medium ${dark ? "text-white" : "text-navy"}`}>
                            {c.label}
                          </span>
                          {c.note && (
                            <span className={`block text-[12.5px] leading-snug ${dark ? "text-white/60" : "text-ink-soft"}`}>
                              {c.note}
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>
                  ))}
                </div>
                <div className={`flex items-center justify-between gap-3 border-t px-6 py-3 text-[13px] ${
                  dark ? "border-white/10 text-white/70" : "border-line bg-paper text-ink-muted"
                }`}>
                  <span>Every service is free to students.</span>
                  <Link href="/contact" onClick={() => setMenu(null)} className={dark ? "font-medium text-white underline underline-offset-4" : "font-medium text-brand underline underline-offset-4"}>
                    Book free counselling
                  </Link>
                </div>
              </div>
            )}

            {item.children && shown && (
              <div
                className={`absolute left-0 top-full z-50 mt-2 min-w-[12rem] overflow-hidden rounded-xl border p-1.5 shadow-hover ${
                  dark ? "border-white/15 bg-black/70 backdrop-blur" : "border-line bg-white"
                }`}
              >
                {item.children.map((c) => (
                  <Link
                    key={c.href}
                    href={c.href}
                    onClick={() => setMenu(null)}
                    className={`block rounded-lg px-3 py-2.5 text-[14px] transition-colors ${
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

function MobileLinks({ dark, close }: { dark: boolean; close: () => void }) {
  const link = dark
    ? "block rounded-lg px-3 py-2.5 text-sm text-white/85 hover:bg-white/10"
    : "block rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-paper";
  const group = `px-3 pt-3 text-[11px] uppercase tracking-wide ${dark ? "text-white/45" : "text-ink-soft"}`;
  return (
    <>
      {NAV.map((item) => {
        if (item.columns) {
          return (
            <div key={item.label}>
              {item.href && (
                <Link href={item.href} onClick={close} className={link}>
                  {item.label}
                </Link>
              )}
              {item.columns.map((col) => (
                <div key={col.heading}>
                  <p className={group}>{col.heading}</p>
                  {col.items
                    .filter((c) => c.href !== item.href)
                    .map((c) => (
                      <Link key={c.href} href={c.href} onClick={close} className={link}>
                        {c.label}
                      </Link>
                    ))}
                </div>
              ))}
            </div>
          );
        }
        if (item.href) {
          return (
            <Link key={item.label} href={item.href} onClick={close} className={link}>
              {item.label}
            </Link>
          );
        }
        return (
          <div key={item.label}>
            <p className={group}>{item.label}</p>
            {item.children!.map((c) => (
              <Link key={c.href} href={c.href} onClick={close} className={link}>
                {c.label}
              </Link>
            ))}
          </div>
        );
      })}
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

  // On the home page the bar sits on the video, then becomes the solid bar
  // once the hero has passed.
  useEffect(() => {
    if (!home) return;
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight - 110);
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
      <header className="fixed inset-x-0 top-0 z-50">
        <div className="container-x flex h-[84px] items-center justify-between gap-4">
          <Link href="/" className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-white.png" alt="SwisSchools — Study in Switzerland" className="h-9 w-auto sm:h-10" />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <NavList dark />
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link href={account.href} className="text-[15.5px] font-medium text-white/85 hover:text-white">
              {account.label}
            </Link>
            <Link href="/contact" className="btn-primary bg-brand hover:bg-brand-600">Free counselling</Link>
          </div>

          <button
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 place-items-center rounded-lg border border-white/40 text-white lg:hidden"
          >
            <span className="text-xl">{open ? "✕" : "☰"}</span>
          </button>
        </div>

        {open && (
          <nav aria-label="Main" className="container-x lg:hidden">
            <div className="rounded-xl border border-white/15 bg-black/75 p-3 backdrop-blur">
              <MobileLinks dark close={() => setOpen(false)} />
              <div className="mt-3 flex gap-2 px-1">
                <Link href={account.href} onClick={() => setOpen(false)} className="btn-outline flex-1 border-white/40 text-white">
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
          <NavList dark={false} />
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
            <MobileLinks dark={false} close={() => setOpen(false)} />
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
