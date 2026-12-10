import Link from "next/link";

export type CostCard = {
  label: string;
  figure: string;
  inr: string;
  note: string;
  /** Tailwind background class for the top rule — each card gets its own tone
   *  so the stack reads as four distinct cards, not one repeated shape. */
  accent: string;
};

/**
 * Sticky card stack. Each card pins a little lower than the one before, so
 * they pile up as the page scrolls past. No JavaScript: position:sticky does
 * all of it, which also means it degrades to a plain list wherever sticky
 * isn't supported.
 */
export default function CostStack({ items }: { items: CostCard[] }) {
  return (
    <div className="space-y-6">
      {items.map((it, i) => (
        <article
          key={it.label}
          className="sticky overflow-hidden rounded-lg border border-line bg-white shadow-card"
          style={{ top: `${120 + i * 16}px` }}
        >
          <div className={`h-1.5 w-full ${it.accent}`} />
          {/* Top-aligned on purpose: when a card is partly covered by the next
              one in the stack, the strip left showing carries the label and the
              figure together rather than a half-cut number. */}
          <div className="grid gap-6 p-7 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:p-9">
            <div>
              <h3 className="font-display text-xl font-bold text-navy sm:text-2xl">{it.label}</h3>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-muted">{it.note}</p>
            </div>
            <div className="sm:text-right">
              <div className="font-display text-3xl font-bold leading-none text-navy sm:text-4xl">{it.figure}</div>
              <div className="mt-2 text-sm text-ink-muted">{it.inr}</div>
            </div>
          </div>
        </article>
      ))}

      <div className="pt-4">
        <Link href="/tools/cost-calculator" className="btn-outline">
          Work out your own total
        </Link>
      </div>
    </div>
  );
}
