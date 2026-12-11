"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/** Ported from the approved design demo, behaviour included: the step advances
 *  with scroll while the panel is pinned, the titles stay clickable at any
 *  width, and the card cross-fades rather than snapping. */
const STEPS = [
  {
    n: "01",
    t: "Profile Assessment",
    d: "We review your marks, test scores and budget against what Swiss universities ask for, so you know where you stand before you apply.",
    c: ["#B6B6BD", "#16161A"],
    a: "135deg",
    s: "13px",
  },
  {
    n: "02",
    t: "Building Your Shortlist",
    d: "A handful of programmes worth applying to, with intakes, deadlines and the total cost set out side by side.",
    c: ["#F2C9CB", "#B3000C"],
    a: "45deg",
    s: "22px",
  },
  {
    n: "03",
    t: "Application & Documents",
    d: "Transcripts, statements and recommendations prepared, submitted and tracked until each decision lands.",
    c: ["#D9D9DE", "#35353D"],
    a: "90deg",
    s: "9px",
  },
  {
    n: "04",
    t: "Funding & Student Visa",
    d: "Scholarships, education loans and the Type D student visa, including the proof of funds the consulate expects.",
    c: ["#F7D5D7", "#E30510"],
    a: "160deg",
    s: "30px",
  },
  {
    n: "05",
    t: "Arrival in Switzerland",
    d: "Accommodation, health insurance and the residence permit you register for in your first two weeks.",
    c: ["#C9C9D0", "#0B0B0D"],
    a: "0deg",
    s: "16px",
  },
];

export default function JourneyStepper({ photos = [] }: { photos?: string[] }) {
  const secRef = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);
  const [drawn, setDrawn] = useState(0);
  const [swapping, setSwapping] = useState(false);

  // Cross-fade the card: fade out, repaint, fade back in.
  useEffect(() => {
    if (at === drawn) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDrawn(at);
      return;
    }
    setSwapping(true);
    const id = window.setTimeout(() => {
      setDrawn(at);
      setSwapping(false);
    }, 170);
    return () => window.clearTimeout(id);
  }, [at, drawn]);

  useEffect(() => {
    const sec = secRef.current;
    if (!sec) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const span = sec.offsetHeight - window.innerHeight;
      if (span <= 0) return; // short section: tap the titles instead
      const p = Math.min(Math.max(-sec.getBoundingClientRect().top / span, 0), 1);
      setAt(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length * 0.999)));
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
  }, []);

  const step = STEPS[drawn];

  return (
    <section className="journey" id="journey" ref={secRef}>
      <div className="jstage">
        <div className="wrap">
          <p className="eyebrow">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 19c0-7 5-12 14-13-1 9-6 13-14 13z" />
              <path d="M5 19c3-4 6-6 10-8" />
            </svg>{" "}
            Your Application Journey
          </p>
          <div className="jgrid">
            <div className="jleft">
              <h2>Your personalised path forward</h2>
              <p>Five stages of guided support, shaped by what Swiss universities actually ask for.</p>
              <Link className="pill pill-dark" href="/contact">
                Begin Your Journey <i>↗</i>
              </Link>
            </div>

            <div className="jmid">
              <p className="jcount">{at + 1} / {STEPS.length} steps</p>
              {/* A compact rail to jump between stages; only the stage you are
                  on is spelled out, as on the reference. */}
              <ul className="jrail">
                {STEPS.map((s, i) => (
                  <li key={s.n} className={i === at ? "on" : undefined}>
                    <button
                      type="button"
                      onClick={() => setAt(i)}
                      aria-current={i === at ? "step" : undefined}
                      aria-label={`Step ${s.n}: ${s.t}`}
                    >
                      ({s.n})
                    </button>
                  </li>
                ))}
              </ul>
              <p className="jactive">
                <small>({STEPS[at].n})</small>
                <b>{STEPS[at].t}</b>
              </p>
              <p className="jdesc">{STEPS[at].d}</p>
            </div>

            <div>
              <div
                className={`jcard${swapping ? " is-swapping" : ""}`}
                style={
                  {
                    "--c1": step.c[0],
                    "--c2": step.c[1],
                    "--a": step.a,
                    "--s": step.s,
                  } as CSSProperties
                }
              >
                {photos.length > 0 ? (
                  <div className="swap" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="cover" src={photos[drawn % photos.length]} alt="" />
                    <div className="wash" />
                  </div>
                ) : (
                  <div className="ph swap" aria-hidden="true" />
                )}
                <div className="frame" aria-hidden="true" />
                <div className="no serif swap">
                  <span>{step.n}</span> <sup>step</sup>
                </div>
                <div className="ttl serif swap">{step.t}</div>
                {photos.length === 0 && <div className="jtag">Image</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
