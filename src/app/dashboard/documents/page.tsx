"use client";

import Link from "next/link";
import { PageHeading } from "@/components/dashboard/DashboardShell";
import { useState } from "react";
import { List, ListState, Row, StatusPill, formatDate, formatSize, useApiData } from "@/components/dashboard/data";
import DocumentUpload from "@/components/DocumentUpload";
import { kindLabel, openDocument, removeDocument } from "@/lib/documents";

type Doc = {
  id: number;
  kind: string;
  originalName: string;
  mimeType?: string | null;
  sizeBytes?: number | null;
  status: string;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  application?: { id: number; reference: string } | null;
};

export default function DocumentsPage() {
  const state = useApiData<{ documents: Doc[] }>("/documents");
  const apps = useApiData<{ items: { id: number; reference: string; programme?: { name: string } }[] }>("/applications?perPage=50");
  const [docError, setDocError] = useState<string | null>(null);

  async function open(id: number) {
    setDocError(null);
    try { await openDocument(id); } catch (e) { setDocError((e as Error).message); }
  }
  async function remove(doc: Doc) {
    if (!window.confirm(`Remove ${doc.originalName}? This cannot be undone.`)) return;
    setDocError(null);
    try { await removeDocument(doc.id); void state.reload(); } catch (e) { setDocError((e as Error).message); }
  }

  return (
    <>
      <PageHeading
        title="Documents"
        intro="Everything you have sent us, and whether it has been checked. Your counsellor will tell you if something needs replacing."
      />

      <div className="mt-8">
        <DocumentUpload
          path="/api/documents"
          applications={(apps.data?.items ?? []).map((a) => ({ id: a.id, reference: a.reference, label: a.programme?.name }))}
          onDone={() => void state.reload()}
        />
        {docError && <p role="alert" className="mt-3 text-[13px] font-semibold text-brand">{docError}</p>}
      </div>

      <ListState
        state={state}
        isEmpty={(d) => d.documents.length === 0}
        empty={{
          title: "No documents yet",
          body: "Upload your passport, transcripts, test scores and proof of funds above. Each one appears here with its review status.",
        }}
      >
        {(d) => (
          <List>
            {d.documents.map((doc) => (
              <Row key={doc.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusPill status={doc.status} />
                      <span className="text-[13px] text-ink-soft">{kindLabel(doc.kind)}</span>
                    </div>
                    <h2 className="mt-2 break-words font-display text-[17px] font-medium text-navy">
                      <button type="button" onClick={() => open(doc.id)} className="text-left hover:text-brand">{doc.originalName}</button>
                    </h2>
                    <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px] text-ink-soft">
                      {formatSize(doc.sizeBytes) && <span>{formatSize(doc.sizeBytes)}</span>}
                      {formatDate(doc.createdAt) && <span>Sent {formatDate(doc.createdAt)}</span>}
                      {formatDate(doc.reviewedAt) && <span>Checked {formatDate(doc.reviewedAt)}</span>}
                      {doc.application && (
                        <Link href="/dashboard/applications" className="underline hover:text-navy">
                          {doc.application.reference}
                        </Link>
                      )}
                    </p>
                    {doc.reviewNote && (
                      <p className="measure mt-3 rounded-lg bg-paper px-4 py-3 text-[14px] leading-relaxed text-ink-muted">
                        <span className="font-medium text-navy">Note from your counsellor: </span>
                        {doc.reviewNote}
                      </p>
                    )}
                  </div>
                  {doc.status !== "APPROVED" && (
                    <button type="button" onClick={() => remove(doc)} className="text-[13px] text-ink-soft underline hover:text-brand">Remove</button>
                  )}
                </div>
              </Row>
            ))}
          </List>
        )}
      </ListState>
    </>
  );
}
