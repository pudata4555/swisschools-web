// Small shared pieces for the tools: a labelled control, a result row, a status chip.

export const control =
  "w-full rounded-lg border border-[#D5DEEA] bg-white px-3 py-2.5 text-[15px] text-[#092759] outline-none focus:border-[#E30510] focus-visible:ring-2 focus-visible:ring-[#E30510]/30";

export function Label({ text, hint, children }: { text: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-[#092759]">{text}</span>
      {hint && <span className="ml-1.5 text-[12px] text-[#6B7A94]">{hint}</span>}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export function Card({ children, dark = false, className = "" }: { children: React.ReactNode; dark?: boolean; className?: string }) {
  return (
    <div
      className={`rounded-2xl p-6 sm:p-7 ${className}`}
      style={dark ? { background: "#092759", color: "#fff" } : { background: "#fff", border: "1px solid #E8EEF6" }}
    >
      {children}
    </div>
  );
}

export type Verdict = "likely" | "possible" | "route" | "unlikely";

const VERDICT: Record<Verdict, { label: string; bg: string; fg: string }> = {
  likely: { label: "Good fit", bg: "#E6F3EA", fg: "#1C6B3A" },
  possible: { label: "Possible", bg: "#FFF4DC", fg: "#7A5300" },
  route: { label: "Needs an extra step", bg: "#E8EEF6", fg: "#092759" },
  unlikely: { label: "Not yet", bg: "#FCE8E9", fg: "#9B0A12" },
};

export function Chip({ v }: { v: Verdict }) {
  const s = VERDICT[v];
  return (
    <span className="text-[11.5px] font-semibold" style={{ background: s.bg, color: s.fg, padding: "0.3rem 0.7rem", borderRadius: 100, whiteSpace: "nowrap" }}>
      {s.label}
    </span>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className="rounded-full border px-4 py-2 text-[13.5px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E30510]"
            style={on ? { background: "#092759", color: "#fff", borderColor: "#092759" } : { background: "#fff", color: "#092759", borderColor: "#D5DEEA" }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
