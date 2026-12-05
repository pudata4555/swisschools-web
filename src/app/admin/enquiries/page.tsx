"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, formatDate, type Enquiry, type Meta } from "@/lib/admin-api";
import { Cell, controlClass, Empty, ErrorNote, Loading, Pager, PageHead, Table } from "@/components/admin/ui";

export default function EnquiriesPage() {
  const [handled, setHandled] = useState("0");
  const [items, setItems] = useState<Enquiry[] | null>(null);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, perPage: 25 });
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    (page: number) => {
      setError(null);
      const qs = new URLSearchParams({ page: String(page) });
      if (handled !== "") qs.set("handled", handled);
      adminApi<{ items: Enquiry[]; meta: Meta }>(`/enquiries?${qs}`)
        .then((d) => {
          setItems(d.items);
          setMeta(d.meta);
        })
        .catch((err) => setError((err as Error).message));
    },
    [handled],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  async function mark(id: number, value: boolean) {
    await adminApi(`/enquiries/${id}`, { method: "PATCH", body: { handled: value } }).catch(() => {});
    load(meta.page);
  }

  return (
    <>
      <PageHead title="Enquiries" intro="Counselling, contact and callback requests from the website." />

      <label className="mt-6 block w-56">
        <span className="mb-1 block text-[12px] font-medium text-navy">Show</span>
        <select value={handled} onChange={(e) => setHandled(e.target.value)} className={`${controlClass} w-full`}>
          <option value="0">Not yet handled</option>
          <option value="1">Handled</option>
          <option value="">All</option>
        </select>
      </label>

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items && !error && <Loading />}
      {items && items.length === 0 && <Empty>Nothing waiting here.</Empty>}

      {items && items.length > 0 && (
        <>
          <Table head={["Name", "Contact", "Message", "Source", "Received", ""]}>
            {items.map((e) => (
              <tr key={e.id}>
                <Cell className="font-semibold text-navy">{e.name}</Cell>
                <Cell>
                  <a href={`mailto:${e.email}`} className="text-navy hover:text-brand">{e.email}</a>
                  {e.phone && <span className="block text-[12px] text-ink-muted">{e.phone}</span>}
                  {e.country && <span className="block text-[12px] text-ink-muted">{e.country}</span>}
                </Cell>
                <Cell className="max-w-sm text-ink-muted">{e.message || "—"}</Cell>
                <Cell className="text-ink-muted">{e.source}</Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(e.createdAt)}</Cell>
                <Cell>
                  <button
                    type="button"
                    onClick={() => mark(e.id, !e.handled)}
                    className="text-[13px] font-semibold text-brand"
                  >
                    {e.handled ? "Reopen" : "Mark handled"}
                  </button>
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
