"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import DocLink from "@/components/DocLink";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { adminApi, formatBytes, formatDate, type AdminDocument, type Meta } from "@/lib/admin-api";
import { Cell, controlClass, Empty, ErrorNote, Loading, Pager, PageHead, StatusTag, Table } from "@/components/admin/ui";

const STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;

function DocumentsList() {
  const params = useSearchParams();
  const [status, setStatus] = useState(params.get("status") || "PENDING");
  const [items, setItems] = useState<AdminDocument[] | null>(null);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, perPage: 25 });
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    (page: number) => {
      setError(null);
      const qs = new URLSearchParams({ page: String(page) });
      if (status) qs.set("status", status);
      adminApi<{ items: AdminDocument[]; meta: Meta }>(`/documents?${qs}`)
        .then((d) => {
          setItems(d.items);
          setMeta(d.meta);
        })
        .catch((err) => setError((err as Error).message));
    },
    [status],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  async function review(id: number, next: "APPROVED" | "REJECTED") {
    setBusy(true);
    try {
      await adminApi(`/documents/${id}`, { method: "PATCH", body: { status: next, reviewNote: reviewNote || undefined } });
      setOpenId(null);
      setReviewNote("");
      load(meta.page);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title="Documents" intro="Transcripts, test scores and passports uploaded by students." />

      <label className="mt-6 block w-56">
        <span className="mb-1 block text-[12px] font-medium text-navy">Status</span>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${controlClass} w-full`}>
          <option value="">All</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
          ))}
        </select>
      </label>

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items && !error && <Loading />}
      {items && items.length === 0 && <Empty>Nothing here to review.</Empty>}

      {items && items.length > 0 && (
        <>
          <Table head={["File", "Student", "Kind", "Size", "Status", "Uploaded", ""]}>
            {items.map((d) => (
              <tr key={d.id}>
                <Cell>
                  <DocLink id={d.id} name={d.originalName} />
                  {d.uploadedBy && d.uploadedBy.role !== "STUDENT" && (
                    <span className="block text-[12px] text-ink-muted">Sent by {d.uploadedBy.fullName}</span>
                  )}
                  {d.application && (
                    <span className="block text-[12px] text-ink-muted">{d.application.reference}</span>
                  )}
                  {d.reviewNote && <span className="block text-[12px] text-ink-muted">Note: {d.reviewNote}</span>}
                </Cell>
                <Cell>
                  <Link href={`/admin/students/${d.student.id}`} className="text-navy hover:text-brand">
                    {d.student.fullName}
                  </Link>
                </Cell>
                <Cell className="text-ink-muted">{d.kind}</Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatBytes(d.sizeBytes)}</Cell>
                <Cell><StatusTag value={d.status} /></Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(d.createdAt)}</Cell>
                <Cell>
                  {openId === d.id ? (
                    <div className="flex w-56 flex-col gap-2">
                      <input
                        type="text"
                        value={reviewNote}
                        onChange={(e) => setReviewNote(e.target.value)}
                        placeholder="Reason, if rejecting"
                        className={controlClass}
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => review(d.id, "APPROVED")}
                          className="btn-navy px-3 py-1.5 text-[13px] disabled:opacity-60"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => review(d.id, "REJECTED")}
                          className="btn-primary px-3 py-1.5 text-[13px] disabled:opacity-60"
                        >
                          Reject
                        </button>
                        <button type="button" onClick={() => setOpenId(null)} className="px-2 text-[13px] text-ink-muted">
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenId(d.id);
                        setReviewNote("");
                      }}
                      className="text-[13px] font-semibold text-brand"
                    >
                      Review
                    </button>
                  )}
                </Cell>
              </tr>
            ))}
          </Table>
          <Pager meta={meta} onPage={load} />
        </>
      )}
    </>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <DocumentsList />
    </Suspense>
  );
}
