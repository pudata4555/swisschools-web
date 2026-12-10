"use client";

import { useEffect, useRef, useState } from "react";

export type PathwayStep = { title: string; body: string };

/**
 * Scroll-driven stepper. The panel pins to the viewport while the page scrolls
 * through a tall wrapper, and the active step advances with scroll progress.
 *
 * Two things learned the hard way, so please keep them:
 *  - Pinning is never gated on viewport WIDTH. An earlier version gated on
 *    min-width:1000px and the counter sat on step 1 forever in narrow panes.
 *  - Below `lg` the pinned panel shows only the active step, so the content
 *    always fits inside one screen. The full list stays in the DOM for
 *    screen readers and for anyone with reduced motion turned on.
 */
export default function PathwayStepper({ steps }: { steps: PathwayStep[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(true);

  // Respect reduced motion: fall back to a plain, fully visible list.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setPinned(!mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!pinned) return;
    const el = wrapRef.current;
    if (!el) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      if (travel <= 0) return;
      const ratio = Math.min(Math.max(-rect.top / travel, 0), 1);
      setActive(Math.min(steps.length - 1, Math.floor(ratio * steps.length)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pinned, steps.length]);

  const pad = (n: number) => String(n).padStart(2, "0");

  if (!pinned) {
    return (
      <div className="container-x py-20 lg:py-24">
        <span className="rule" />
        <h2 className="mt-4 font-display text-3xl font-bold text-navy sm:text-4xl">The Swiss pathway</h2>
        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.title} className="border-t-2 border-navy pt-5">
              <span className="font-display text-sm font-bold text-brand">{pad(i + 1)}</span>
              <h3 className="mt-2 font-display text-xl font-bold text-navy">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative" style={{ height: `${steps.length * 85}vh` }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="container-x grid w-full items-center gap-10 pt-16 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-16 lg:pt-20">
          <div>
            <span className="rule" />
            <h2 className="mt-4 font-display text-3xl font-bold text-navy sm:text-4xl">The Swiss pathway</h2>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-ink-muted">
              Five steps, in the order you will actually meet them.
            </p>
            <div className="mt-8 flex items-baseline gap-3">
              <span className="font-display text-[4.5rem] font-bold leading-none text-navy sm:text-[5.5rem]">
                {pad(active + 1)}
              </span>
              <span className="text-lg text-ink-soft">/ {pad(steps.length)}</span>
            </div>
            <div className="mt-6 flex gap-2" aria-hidden="true">
              {steps.map((s, i) => (
                <span
                  key={s.title}
                  className={`h-[3px] flex-1 transition-colors duration-300 ${i <= active ? "bg-brand" : "bg-line"}`}
                />
              ))}
            </div>
          </div>

          {/* Full list: large screens, and the accessible copy everywhere. */}
          <ol className="hidden lg:block">
            {steps.map((s, i) => {
              const on = i === active;
              return (
                <li
                  key={s.title}
                  aria-current={on ? "step" : undefined}
                  className={`flex gap-6 border-t py-5 transition-colors duration-300 ${on ? "border-navy" : "border-line"}`}
                >
                  <span
                    className={`mt-1.5 w-7 shrink-0 font-display text-sm font-bold transition-colors duration-300 ${
                      on ? "text-brand" : "text-ink-soft"
                    }`}
                  >
                    {pad(i + 1)}
                  </span>
                  <div>
                    <h3
                      className={`font-display text-2xl font-bold transition-colors duration-300 ${
                        on ? "text-navy" : "text-ink-soft"
                      }`}
                    >
                      {s.title}
                    </h3>
                    <p
                      className={`mt-2 max-w-xl text-[15px] leading-relaxed transition-opacity duration-300 ${
                        on ? "text-ink-muted opacity-100" : "text-ink-soft opacity-50"
                      }`}
                    >
                      {s.body}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Compact view below lg, so the pinned panel always fits one screen. */}
          <div className="lg:hidden" aria-hidden="true">
            <div className="border-t-2 border-navy pt-5">
              <h3 className="font-display text-2xl font-bold text-navy">{steps[active].title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">{steps[active].body}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
