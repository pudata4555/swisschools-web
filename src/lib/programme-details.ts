/**
 * Full programme content, held in our own database.
 *
 * The listings still come from the legacy catalogue, which carries little more
 * than a name and a duration. Where a university has given us a programme
 * document, the content lives here and the programme page renders it. A
 * programme we hold nothing for returns null and the page is unchanged.
 */

export type Pair = { label: string; value: string };

export type ProgrammeDetails = {
  name: string;
  slug: string;
  university: string;
  universitySlug: string;
  degreeAwarded?: string | null;
  department?: string | null;
  applicationDeadline?: string | null;
  source?: string | null;
  updatedAt?: string | null;

  programmeName?: string;
  duration?: string | null;
  credits?: string | null;
  language?: string | null;
  studyMode?: string | null;
  campus?: string | null;
  intake?: string | null;
  internship?: string | null;
  otherFacts?: Record<string, string>;

  about?: string;
  specialisations?: { lead?: string; items?: string[]; groups?: Record<string, string[]> };
  structure?: { lead?: string; items?: string[]; groups?: Record<string, string[]> };
  highlights?: string[];
  careers?: { lead?: string; roles?: string[]; groups?: Record<string, string[]> };
  outcomes?: { lead?: string; items?: string[] };
  admission?: {
    lead?: string;
    academic?: string[];
    language?: string[];
    documents?: string[];
    other?: Record<string, string[]>;
    items?: string[];
  };
  tuition?: { fees?: Pair[]; living?: Pair[]; total?: string; note?: string };
  ideal?: string;
  why?: string[];
};

const base = () => process.env.AUTH_API_ORIGIN || "http://127.0.0.1:4300";

export async function getProgrammeDetails(
  name: string,
  university?: string,
): Promise<ProgrammeDetails | null> {
  if (!name) return null;
  const qs = new URLSearchParams({ name });
  if (university) qs.set("university", university);
  try {
    const res = await fetch(`${base()}/api/programme-details?${qs}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { found?: boolean; programme?: ProgrammeDetails };
    return data.found && data.programme ? data.programme : null;
  } catch {
    return null;
  }
}
