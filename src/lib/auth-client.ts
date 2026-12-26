"use client";

export type { Role } from "./roles";
import type { Role } from "./roles";

export type Student = {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  country: string | null;
  role: Role;
  emailVerified: boolean;
  branchId?: number | null;
  agencyId?: number | null;
  universityId?: number | null;
};

const TOKEN_KEY = "swisschools_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage blocked; the session lasts for this page only */
  }
}

export class ApiError extends Error {
  status: number;
  needsVerification: boolean;
  constructor(message: string, status: number, needsVerification = false) {
    super(message);
    this.status = status;
    this.needsVerification = needsVerification;
  }
}

/** Calls the API, which is served under this site's own origin. Pass a full path. */
export async function apiFetch<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const { method = "GET", body, auth = false } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("We could not reach the server. Check your connection and try again.", 0);
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* empty or non-JSON response */
  }

  if (!res.ok) {
    throw new ApiError(
      typeof data.error === "string" ? data.error : "Something went wrong. Please try again.",
      res.status,
      data.needsVerification === true,
    );
  }
  return data as T;
}

/** Shorthand for the /api/auth routes. */
export const api = <T = unknown>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
) => apiFetch<T>(`/api/auth${path}`, options);

/**
 * Shorthand for the /api/me routes — the logged-in student's own records.
 * These always need the token, so it is sent without asking.
 */
export const apiMe = <T = unknown>(
  path: string,
  options: { method?: string; body?: unknown } = {},
) => apiFetch<T>(`/api/me${path}`, { ...options, auth: true });
