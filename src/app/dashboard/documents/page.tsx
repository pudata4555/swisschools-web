"use client";

import Link from "next/link";
import { PageHeading } from "@/components/dashboard/DashboardShell";
import { List, ListState, Row, StatusPill, formatDate, formatSize, useApiData } from "@/components/dashboard/data";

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

const KINDS: Record<string, string> = {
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

export default function DocumentsPage() {
  const state = useApiData<{ documents: Doc[] }>("/documents");

  return (
    <>
      <PageHeading
        title="Documents"
        intro="Everything you have sent us, and whether it has been checked. Your counsellor will tell you if something needs replacing."
      />

      <ListState
        state={state}
        isEmpty={(d) => d.documents.length === 0}
        empty={{
          title: "No documents yet",
          body: "Transcripts, passport, test scores and proof of funds will appear here once you send them to your counsellor.",
          action: (
            <Link href="/contact" className="btn-primary">
              Ask your counsellor
            </Link>
          ),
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
                      <span className="text-[13px] text-ink-soft">{KINDS[doc.kind] ?? doc.kind}</span>
                    </div>
                    <h2 className="mt-2 break-words font-display text-[17px] font-medium text-navy">{doc.originalName}</h2>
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
                </div>
              </Row>
            ))}
          </List>
        )}
      </ListState>
    </>
  );
}
