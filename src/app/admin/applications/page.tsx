"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  adminApi, formatDate, humanise, APPLICATION_STATUSES,
  type AdminApplication, type Meta,
} from "@/lib/admin-api";
import { Cell, controlClass, Empty, ErrorNote, Loading, Pager, PageHead, StatusTag, Table } from "@/components/admin/ui";

function ApplicationsList() {
  const params = useSearchParams();
  const [status, setStatus] = useState(params.get("status") || "");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [mine, setMine] = useState(false);

  const [items, setItems] = useState<AdminApplication[] | null>(null);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, perPage: 25 });
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    (page: number) => {
      setError(null);
      const qs = new URLSearchParams({ page: String(page) });
      if (status) qs.set("status", status);
      if (search) qs.set("q", search);
      if (mine) qs.set("mine", "1");
      adminApi<{ items: AdminApplication[]; meta: Meta }>(`/applications?${qs}`)
        .then((d) => {
          setItems(d.items);
          setMeta(d.meta);
        })
        .catch((err) => setError((err as Error).message));
    },
    [status, search, mine],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  return (
    <>
      <PageHead title="Applications" intro="Every application, with where it stands and who is handling it." />

      <div className="mt-6 flex flex-wrap items-end gap-2">
        <label className="block">
          <span className="mb-1 block text-[12px] font-medium text-navy">Stage</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={controlClass}>
            <option value="">All stages</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>{humanise(s)}</option>
            ))}
          </select>
        </label>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(query.trim());
          }}
          className="flex items-end gap-2"
        >
          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-navy">Search</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Reference, student name or email"
              className={`${controlClass} w-72`}
            />
          </label>
          <button type="submit" className="btn-navy px-4 py-2 text-sm">Search</button>
        </form>

        <label className="flex items-center gap-2 pb-2 text-[14px] text-ink">
          <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />
          Only mine
        </label>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items && !error && <Loading />}
      {items && items.length === 0 && <Empty>No applications match these filters.</Empty>}

      {items && items.length > 0 && (
        <>
          <Table head={["Reference", "Student", "Programme", "Intake", "Counsellor", "Status", "Updated"]}>
            {items.map((a) => (
              <tr key={a.id}>
                <Cell>
                  <Link href={`/admin/applications/${a.id}`} className="font-semibold text-navy hover:text-brand">
                    {a.reference}
                  </Link>
                </Cell>
                <Cell>
                  {a.student.fullName}
                  <span className="block text-[12px] text-ink-muted">{a.student.email}</span>
                </Cell>
                <Cell>
                  {a.programme.name}
                  <span className="block text-[12px] text-ink-muted">{a.programme.university.name}</span>
                </Cell>
                <Cell className="text-ink-muted">{a.intake || "—"}</Cell>
                <Cell className="text-ink-muted">{a.counsellor?.fullName || "Unassigned"}</Cell>
                <Cell><StatusTag value={a.status} /></Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(a.updatedAt)}</Cell>
              </tr>
            ))}
          </Table>
          <Pager meta={meta} onPage={load} />
        </>
      )}
    </>
  );
}

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ApplicationsList />
    </Suspense>
  );
}
