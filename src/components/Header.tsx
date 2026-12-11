"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/universities", label: "Universities" },
  { href: "/courses", label: "Courses" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/tools", label: "Tools" },
  { href: "/guides", label: "Guides" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

/** Nav shown inside the floating home-page bar — shorter than the full list,
 *  as in the design demo. */
const HOME_NAV = [
  { href: "/#why", label: "Why Switzerland" },
  { href: "/universities", label: "Universities" },
  { href: "/#journey", label: "How It Works" },
  { href: "/#essentials", label: "Essentials" },
  { href: "/guides", label: "Guides" },
  { href: "/contact", label: "Contact" },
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

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { student } = useAuth();
  const home = pathname === "/";

  // On the home page the bar floats over the hero, then turns solid once the
  // hero has passed — white-on-white would be unreadable otherwise.
  useEffect(() => {
    if (!home) return;
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight - 90);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [home]);

  const accountLink = student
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

          <nav className="ml-auto hidden items-center gap-2 rounded-full border border-white/15 bg-white/10 px-[1.1rem] py-2 text-[11.5px] backdrop-blur lg:flex">
            {HOME_NAV.map((n, i) => (
              <span key={n.href} className="flex items-center gap-2">
                {i > 0 && <em className="not-italic text-[9px] text-white/40">•</em>}
                <Link href={n.href} className="text-white/85 hover:text-white">{n.label}</Link>
              </span>
            ))}
          </nav>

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
          <div className="wrap mt-3 rounded-xl border border-white/15 bg-[#061A3D]/95 p-3 backdrop-blur lg:hidden">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm text-white/85 hover:bg-white/10"
              >
                {n.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 px-1">
              <Link href={accountLink.href} onClick={() => setOpen(false)} className="pill pill-glass flex-1 justify-center">
                {accountLink.label}
              </Link>
            </div>
          </div>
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

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => {
            const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`relative px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "text-navy after:absolute after:bottom-0 after:left-3.5 after:right-3.5 after:h-[2px] after:bg-brand"
                    : "text-ink-muted hover:text-navy"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link href={accountLink.href} className="btn-ghost">{accountLink.label}</Link>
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
        <div className="border-t border-line bg-white lg:hidden">
          <div className="container-x flex flex-col py-3">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-paper"
              >
                {n.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 px-1">
              <Link href={accountLink.href} onClick={() => setOpen(false)} className="btn-outline flex-1">
                {student ? "Dashboard" : "Log in"}
              </Link>
              <Link href="/contact" onClick={() => setOpen(false)} className="btn-primary flex-1">Counselling</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
