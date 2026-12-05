"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, formatDate, humanise, SERVICE_STATUSES, type AdminService, type Meta, type ServiceStatus } from "@/lib/admin-api";
import { Cell, controlClass, Empty, ErrorNote, Loading, Pager, PageHead, StatusTag, Table } from "@/components/admin/ui";

export default function ServicesPage() {
  const [status, setStatus] = useState("");
  const [items, setItems] = useState<AdminService[] | null>(null);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, perPage: 25 });
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    (page: number) => {
      setError(null);
      const qs = new URLSearchParams({ page: String(page) });
      if (status) qs.set("status", status);
      adminApi<{ items: AdminService[]; meta: Meta }>(`/services?${qs}`)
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

  async function update(id: number, body: Record<string, unknown>) {
    setBusy(true);
    try {
      await adminApi(`/services/${id}`, { method: "PATCH", body });
      setOpenId(null);
      setReply("");
      load(meta.page);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title="Service requests" intro="Accommodation, insurance, forex, travel, loans and visa help." />

      <label className="mt-6 block w-56">
        <span className="mb-1 block text-[12px] font-medium text-navy">Status</span>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${controlClass} w-full`}>
          <option value="">All</option>
          {SERVICE_STATUSES.map((s) => (
            <option key={s} value={s}>{humanise(s)}</option>
          ))}
        </select>
      </label>

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items && !error && <Loading />}
      {items && items.length === 0 && <Empty>No requests match this filter.</Empty>}

      {items && items.length > 0 && (
        <>
          <Table head={["Student", "Kind", "Details", "Status", "Raised", ""]}>
            {items.map((s) => (
              <tr key={s.id}>
                <Cell>
                  <Link href={`/admin/students/${s.student.id}`} className="font-semibold text-navy hover:text-brand">
                    {s.student.fullName}
                  </Link>
                  <span className="block text-[12px] text-ink-muted">{s.student.phone || s.student.email}</span>
                </Cell>
                <Cell className="whitespace-nowrap">{humanise(s.kind)}</Cell>
                <Cell className="max-w-sm">
                  <span className="block text-ink">{s.details}</span>
                  {s.response && <span className="mt-1 block text-[12px] text-ink-muted">Reply: {s.response}</span>}
                </Cell>
                <Cell><StatusTag value={s.status} /></Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(s.createdAt)}</Cell>
                <Cell>
                  {openId === s.id ? (
                    <div className="flex w-60 flex-col gap-2">
                      <textarea
                        value={reply}
                        onChange={(e) => setReply(e.target.value)}
                        rows={3}
                        placeholder="Reply to the student"
                        className={`${controlClass} w-full`}
                      />
                      <div className="flex flex-wrap gap-2">
                        {(["IN_PROGRESS", "RESOLVED", "CLOSED"] as ServiceStatus[]).map((next) => (
                          <button
                            key={next}
                            type="button"
                            disabled={busy}
                            onClick={() => update(s.id, { status: next, response: reply || undefined })}
                            className="rounded-md border border-line px-2.5 py-1.5 text-[12px] font-semibold text-navy disabled:opacity-60"
                          >
                            {humanise(next)}
                          </button>
                        ))}
                        <button type="button" onClick={() => setOpenId(null)} className="px-2 text-[12px] text-ink-muted">
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenId(s.id);
                        setReply(s.response || "");
                      }}
                      className="text-[13px] font-semibold text-brand"
                    >
                      Handle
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
