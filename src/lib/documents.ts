// Uploading and opening documents. Both need the login token, which a plain
// link or a JSON fetch cannot carry, so they go through these helpers.

import { ApiError, getToken } from "@/lib/auth-client";

export const DOC_KINDS: Record<string, string> = {
  PASSPORT: "Passport",
  TRANSCRIPT: "Transcript",
  DEGREE: "Degree certificate",
  ENGLISH_TEST: "English test score",
  CV: "CV",
  SOP: "Statement of purpose",
  LOR: "Letter of recommendation",
  FINANCIAL: "Proof of funds",
  PHOTO: "Photograph",
  OTHER: "Other",
};

export const kindLabel = (k: string) => DOC_KINDS[k] ?? DOC_KINDS[k.toUpperCase()] ?? k;

export const ACCEPT = ".pdf,.jpg,.jpeg,.png,.heic,.doc,.docx";
export const MAX_MB = 10;

/** POSTs one file as multipart to an /api path. Returns the created document. */
export async function uploadDocument<T = unknown>(
  path: string,
  file: File,
  fields: { kind: string; applicationId?: number | null },
): Promise<T> {
  if (file.size > MAX_MB * 1024 * 1024) throw new ApiError(`That file is larger than ${MAX_MB} MB.`, 400);
  const form = new FormData();
  form.append("kind", fields.kind);
  if (fields.applicationId) form.append("applicationId", String(fields.applicationId));
  // The file goes last: the server reads the other fields before it.
  form.append("file", file);

  const token = getToken();
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
  } catch {
    throw new ApiError("We could not reach the server. Check your connection and try again.", 0);
  }
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* empty */
  }
  if (!res.ok) throw new ApiError(typeof data.error === "string" ? data.error : "The upload did not go through. Please try again.", res.status);
  return data as T;
}

/** Fetches a document with the login token and opens it in a new tab. */
export async function openDocument(id: number) {
  // Open the tab first, inside the click, so pop-up blockers allow it.
  const tab = window.open("", "_blank");
  const token = getToken();
  const res = await fetch(`/api/documents/${id}/file`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    let message = "This document could not be opened.";
    try {
      const d = (await res.json()) as { error?: string };
      if (d.error) message = d.error;
    } catch {
      /* not JSON */
    }
    tab?.close();
    throw new ApiError(message, res.status);
  }
  const url = URL.createObjectURL(await res.blob());
  if (tab) tab.location.href = url;
  else window.location.href = url;
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** DELETEs a document the caller may remove. */
export async function removeDocument(id: number) {
  const token = getToken();
  const res = await fetch(`/api/documents/${id}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    let message = "This document could not be removed.";
    try {
      const d = (await res.json()) as { error?: string };
      if (d.error) message = d.error;
    } catch {
      /* not JSON */
    }
    throw new ApiError(message, res.status);
  }
}
