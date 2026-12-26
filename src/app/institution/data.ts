"use client";

import { portalApi } from "@/components/PortalShell";

export type Uni = Record<string, string | number | boolean | null> & { id: number; name: string; slug: string };
export type ProgRow = { id: number; name: string; level: string; language: string | null; duration: string | null; intakes: string | null; tuitionAmount: string | null; tuitionPeriod: string | null; active: boolean };
export type EditRow = { id: number; entity: string; entityId: number | null; status: string; note: string | null; createdAt: string; reviewedAt: string | null; data: string };
export type Profile = { university: Uni; programmes: ProgRow[]; edits: EditRow[]; applications: Record<string, number> };

export const loadProfile = () => portalApi<Profile>("institution", "/profile");

/** Sends only the fields that changed. */
export async function proposeChange(entity: "UNIVERSITY" | "PROGRAMME", before: Record<string, unknown>, after: Record<string, unknown>, entityId?: number) {
  const data = Object.fromEntries(
    Object.entries(after).filter(([k, v]) => String(v ?? "") !== String(before[k] ?? "")).map(([k, v]) => [k, v === "" ? null : v]),
  );
  if (!Object.keys(data).length) throw new Error("Nothing has changed.");
  return portalApi<{ message: string }>("institution", "/edits", { method: "POST", body: { entity, entityId, data } });
}
