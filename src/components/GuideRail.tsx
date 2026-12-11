"use client";

import Link from "next/link";
import { useRef } from "react";

export type RailItem = { slug: string; title: string; tag: string; image?: string };

/** Horizontal guides rail with arrow controls, as in the design demo. */
export default function GuideRail({ items }: { items: RailItem[] }) {
  const rail = useRef<HTMLDivElement>(null);

  const step = (dir: number) => {
    const el = rail.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div>
      <div
        className="rail"
        ref={rail}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        {items.map((g) => (
          <article className="gcard" key={g.slug}>
            <Link href={`/guides/${g.slug}`}>
              <div className="shot">
                {g.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="cover" src={g.image} alt="" />
                ) : (
                  <div className="ph" aria-hidden="true">
                    <span>Image</span>
                  </div>
                )}
                <span className="gtag">{g.tag}</span>
              </div>
              <h3>{g.title}</h3>
            </Link>
          </article>
        ))}
      </div>
      <div className="grow-foot">
        <Link className="pill pill-line" href="/guides">
          Explore All Guides <i>↗</i>
        </Link>
        <div className="arrows">
          <button type="button" onClick={() => step(-1)} aria-label="Previous guides">←</button>
          <button type="button" onClick={() => step(1)} aria-label="Next guides">→</button>
        </div>
      </div>
    </div>
  );
}
