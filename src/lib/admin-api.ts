"use client";

import { apiFetch } from "@/lib/auth-client";

/** Every admin call is authenticated. */
export const adminApi = <T = unknown>(
  path: string,
  options: { method?: string; body?: unknown } = {},
) => apiFetch<T>(`/api/admin${path}`, { ...options, auth: true });

export const meApi = <T = unknown>(
  path: string,
  options: { method?: string; body?: unknown } = {},
) => apiFetch<T>(`/api/me${path}`, { ...options, auth: true });

// ------------------------------------------------------------------ types

export type Meta = { total: number; page: number; perPage: number };

export type ApplicationStatus =
  | "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "DOCUMENTS_REQUESTED" | "OFFER_RECEIVED"
  | "OFFER_ACCEPTED" | "REJECTED" | "VISA_APPLIED" | "ENROLLED" | "WITHDRAWN";

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "DRAFT", "SUBMITTED", "UNDER_REVIEW", "DOCUMENTS_REQUESTED", "OFFER_RECEIVED",
  "OFFER_ACCEPTED", "REJECTED", "VISA_APPLIED", "ENROLLED", "WITHDRAWN",
];

export type DocumentStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ServiceStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
export const SERVICE_STATUSES: ServiceStatus[] = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

export type Person = { id: number; fullName: string; email?: string | null };

export type UniversityRef = { id: number; name: string; city?: string | null; imageUrl?: string | null };

export type ProgrammeRef = {
  id: number;
  name: string;
  level: string;
  duration?: string | null;
  university: UniversityRef;
};

export type AdminApplication = {
  id: number;
  reference: string;
  status: ApplicationStatus;
  intake: string | null;
  submittedAt: string | null;
  updatedAt: string;
  student: Person & { country?: string | null };
  programme: ProgrammeRef;
  counsellor: Person | null;
};

export type AdminDocument = {
  id: number;
  kind: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  reviewNote: string | null;
  createdAt: string;
  student: Person;
  application: { id: number; reference: string } | null;
  uploadedBy?: { id: number; fullName: string; role: string } | null;
};

export type AdminService = {
  id: number;
  kind: string;
  details: string;
  status: ServiceStatus;
  response: string | null;
  createdAt: string;
  updatedAt: string;
  student: Person & { phone?: string | null };
  assignedTo: Person | null;
};

export const LEAD_STAGES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "COUNSELLING",
  "APPLYING",
  "WON",
  "LOST",
] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];

export const STAGE_LABELS: Record<LeadStage, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  COUNSELLING: "Counselling",
  APPLYING: "Applying",
  WON: "Won",
  LOST: "Lost",
};

/** The stages a lead is still being worked in. */
export const OPEN_STAGES: LeadStage[] = ["NEW", "CONTACTED", "QUALIFIED", "COUNSELLING", "APPLYING"];

export type Enquiry = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  country: string | null;
  message: string | null;
  source: string;
  handled: boolean;
  createdAt: string;
  updatedAt?: string;
  stage: LeadStage;
  nextActionAt: string | null;
  nextAction: string | null;
  lostReason: string | null;
  owner: Person | null;
  student: Person | null;
  city?: string | null;
  branch?: { id: number; name: string } | null;
};

export type LeadEvent = {
  id: number;
  kind: string;
  detail: string | null;
  createdAt: string;
  actor: Person | null;
};

// ---------------------------------------------------------------- helpers

/** "OFFER_RECEIVED" to "Offer received". */
export function humanise(value: string): string {
  const s = value.replace(/_/g, " ").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
