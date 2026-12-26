// The legacy data contains U+FFFD replacement characters where accents or
// dashes were lost. We never guess a letter; we drop the marker and tidy
// spacing. The proper fix is re-encoding during the data migration.
export function clean(input?: string | null): string {
  if (!input) return "";
  return input
    .replace(/^[\s?\uFEFF\u200B]+(?=\p{L})/u, "")
    .replace(/\s*�\s*/g, (m) => (m.includes(" ") ? " – " : ""))
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Normalise the messy free-text level values into canonical buckets.
const JUNK_LEVELS = new Set([
  "duration", "programme type", "program type", "n/a", "na", "-", "level",
  "programme", "program", "course", "type",
]);

export function normalizeLevel(level?: string): string {
  const l = (level || "").toLowerCase();
  if (l.includes("phd") || l.includes("doctor")) return "Doctorate";
  if (l.includes("mba")) return "MBA";
  if (l.includes("master")) return "Masters";
  if (l.includes("bachelor")) return "Bachelor";
  if (l.includes("diploma")) return "Diploma";
  if (l.includes("certificate")) return "Certificate";
  if (l.includes("foundation")) return "Foundation";
  if (l.includes("minor")) return "Minor";
  // The legacy data has column headers sitting in the level column. They are
  // not levels and should not appear in the filter.
  if (JUNK_LEVELS.has(l.trim())) return "Programme";
  return level ? clean(level) : "Programme";
}

const PERIOD_WORD: Record<string, string> = { semester: "per semester", year: "per year", programme: "for the programme" };

export function tuitionLabel(c: {
  tuition?: { amount?: number | null; max?: number | null; currency?: string; period?: string; onRequest?: boolean };
  tuitionFeePerSemester?: number | string;
  currency?: string;
}): string {
  const t = c.tuition;
  const n = (x: number) => x.toLocaleString("en-US", { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 });
  if (t && typeof t.amount === "number" && t.amount > 0) {
    const range = t.max && t.max > t.amount ? `${n(t.amount)}–${n(t.max)}` : n(t.amount);
    const period = t.period ? PERIOD_WORD[t.period.toLowerCase()] ?? `per ${t.period}` : "";
    return `${t.currency || "CHF"} ${range}${period ? " " + period : ""}`;
  }
  if (typeof c.tuitionFeePerSemester === "number" && c.tuitionFeePerSemester > 0) {
    return `${c.currency || "CHF"} ${n(c.tuitionFeePerSemester)} per semester`;
  }
  return "Tuition on request";
}

export function formatDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
