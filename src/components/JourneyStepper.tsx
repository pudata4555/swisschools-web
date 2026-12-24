"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/** Ported from the approved design demo, behaviour included: the step advances
 *  with scroll while the panel is pinned, the titles stay clickable at any
 *  width, and the card cross-fades rather than snapping. */
type Step = {
  n: string;
  t: string;
  d: string;
  /** Artwork pinned to this stage. Stages without one fall back to a campus photograph. */
  img?: string;
  c: string[];
  a: string;
  s: string;
};

const STEPS: Step[] = [
  {
    n: "01",
    t: "Profile Assessment",
    d: "We review your marks, test scores and budget against what Swiss universities ask for, so you know where you stand before you apply.",
    img: "/media/journey/01-assessment.jpg",
    c: ["#B6B6BD", "#16161A"],
    a: "135deg",
    s: "13px",
  },
  {
    n: "02",
    t: "Building Your Shortlist",
    d: "A handful of programmes worth applying to, with intakes, deadlines and the total cost set out side by side.",
    img: "/media/journey/02-shortlist.jpg",
    c: ["#F2C9CB", "#B3000C"],
    a: "45deg",
    s: "22px",
  },
  {
    n: "03",
    t: "Application & Documents",
    d: "Transcripts, statements and recommendations prepared, submitted and tracked until each decision lands.",
    img: "/media/journey/03-application-documents.jpg",
    c: ["#D9D9DE", "#35353D"],
    a: "90deg",
    s: "9px",
  },
  {
    n: "04",
    t: "Funding & Student Visa",
    d: "Scholarships, education loans and the Type D student visa, including the proof of funds the consulate expects.",
    img: "/media/journey/04-funding-visa.jpg",
    c: ["#F7D5D7", "#E30510"],
    a: "160deg",
    s: "30px",
  },
  {
    n: "05",
    t: "Arrival in Switzerland",
    d: "Accommodation, health insurance and the residence permit you register for in your first two weeks.",
    img: "/media/journey/05-arrival.jpg",
    c: ["#C9C9D0", "#0B0B0D"],
    a: "0deg",
    s: "16px",
  },
];

export type JourneyText = {
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  steps: { title: string; body: string }[];
};

export default function JourneyStepper({
  photos = [],
  text,
}: {
  photos?: string[];
  text?: JourneyText;
}) {
  // The stage copy is editable from the admin panel; the artwork and numbering
  // stay here, paired by position.
  const steps = STEPS.map((s, i) => ({
    ...s,
    t: text?.steps?.[i]?.title ?? s.t,
    d: text?.steps?.[i]?.body ?? s.d,
  }));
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

  // Fetch the stage artwork up front so the card does not flash mid-scroll.
  useEffect(() => {
    for (const s of STEPS) {
      if (s.img) new window.Image().src = s.img;
    }
  }, []);

  useEffect(() => {
    const sec = secRef.current;
    if (!sec) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const span = sec.offsetHeight - window.innerHeight;
      if (span <= 0) return; // short section: tap the titles instead
      const p = Math.min(Math.max(-sec.getBoundingClientRect().top / span, 0), 1);
      setAt(Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999)));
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

  const step = steps[drawn];
  // A stage keeps its own artwork; the rest borrow a campus photograph.
  const art = step.img ?? (photos.length > 0 ? photos[drawn % photos.length] : null);

  return (
    <section className="journey" id="journey" ref={secRef}>
      <div className="jstage">
        <div className="wrap">
          <p className="eyebrow">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 19c0-7 5-12 14-13-1 9-6 13-14 13z" />
              <path d="M5 19c3-4 6-6 10-8" />
            </svg>{" "}
            {text?.eyebrow ?? "Your Application Journey"}
          </p>
          <div className="jgrid">
            <div className="jleft">
              <h2>{text?.title ?? "Your personalised path forward"}</h2>
              <p>{text?.body ?? "Five stages of guided support, shaped by what Swiss universities actually ask for."}</p>
              <Link className="pill pill-dark" href="/contact">
                {text?.cta ?? "Begin Your Journey"} <i>↗</i>
              </Link>
            </div>

            <div className="jmid">
              <p className="jcount">{at + 1} / {steps.length} steps</p>
              <p className="jactive">
                <small>({steps[at].n})</small>
                <b>{steps[at].t}</b>
              </p>
              <p className="jdesc">{steps[at].d}</p>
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
                {art ? (
                  <div className="swap" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="cover" src={art} alt="" />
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
                {!art && <div className="jtag">Image</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
