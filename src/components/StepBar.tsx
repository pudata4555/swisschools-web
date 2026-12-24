"use client";

import { useEffect, useState } from "react";

/** The in-page menu of steps on /students. Sticks under the site header and marks the step in view. */
export default function StepBar({ steps }: { steps: { id: string; label: string }[] }) {
  const [top, setTop] = useState(0);
  const [active, setActive] = useState(steps[0]?.id);

  useEffect(() => {
    const header = document.querySelector("header");
    const measure = () => setTop(header ? header.getBoundingClientRect().height : 0);
    measure();
    window.addEventListener("resize", measure);

    const seen = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    steps.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) seen.observe(el);
    });
    return () => {
      window.removeEventListener("resize", measure);
      seen.disconnect();
    };
  }, [steps]);

  return (
    <nav aria-label="Steps" className="st-bar" style={{ top }}>
      <div className="wrap st-bar-in">
        {steps.map((s, i) => {
          const on = s.id === active;
          return (
            <a key={s.id} href={`#${s.id}`} className={`st-chip${on ? " is-on" : ""}`} aria-current={on ? "step" : undefined}>
              <b>{String(i + 1).padStart(2, "0")}</b> {s.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
