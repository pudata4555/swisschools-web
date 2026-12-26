// Server side: the eligibility thresholds as saved in the admin, or the defaults.
import { parseRules, RULES_KEY, type Rules } from "@/lib/eligibility";
import { getSiteText } from "@/lib/site-text";

export async function getToolRules(): Promise<Rules> {
  const text = await getSiteText();
  return parseRules(text[RULES_KEY]);
}

/** "Thresholds reviewed by Priya Shah on 26 December 2026." or null. */
export function reviewLine(rules: Rules): string | null {
  if (!rules.reviewedBy || !rules.reviewedAt) return null;
  const d = new Date(rules.reviewedAt);
  const when = Number.isNaN(d.getTime()) ? rules.reviewedAt : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return `The thresholds behind these results were last reviewed by ${rules.reviewedBy}, SwisSchools counsellor, on ${when}.`;
}
