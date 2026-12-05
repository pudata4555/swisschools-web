"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, formatDate, type Meta } from "@/lib/admin-api";
import { Cell, controlClass, Empty, ErrorNote, Loading, Pager, PageHead, Table } from "@/components/admin/ui";

type Student = {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  country: string | null;
  emailVerified: boolean;
  active: boolean;
  createdAt: string;
  _count: { applications: number; documents: number; shortlist: number };
};

export default function StudentsPage() {
  const [items, setItems] = useState<Student[] | null>(null);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, perPage: 25 });
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback((page: number, q: string) => {
    setError(null);
    adminApi<{ items: Student[]; meta: Meta }>(`/students?page=${page}&q=${encodeURIComponent(q)}`)
      .then((d) => {
        setItems(d.items);
        setMeta(d.meta);
      })
      .catch((err) => setError((err as Error).message));
  }, []);

  useEffect(() => {
    load(1, search);
  }, [load, search]);

  return (
    <>
      <PageHead title="Students" intro="Everyone who has created an account on the site." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(query.trim());
        }}
        className="mt-6 flex flex-wrap gap-2"
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name, email or phone"
          className={`${controlClass} w-64`}
        />
        <button type="submit" className="btn-navy px-4 py-2 text-sm">Search</button>
        {search && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSearch("");
            }}
            className="btn-ghost px-4 py-2 text-sm"
          >
            Clear
          </button>
        )}
      </form>

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items && !error && <Loading />}

      {items && items.length === 0 && (
        <Empty>{search ? "No students match that search." : "No students have signed up yet."}</Empty>
      )}

      {items && items.length > 0 && (
        <>
          <Table head={["Name", "Contact", "Country", "Applications", "Joined", ""]}>
            {items.map((s) => (
              <tr key={s.id}>
                <Cell>
                  <Link href={`/admin/students/${s.id}`} className="font-semibold text-navy hover:text-brand">
                    {s.fullName}
                  </Link>
                  {!s.emailVerified && (
                    <span className="ml-2 text-[11px] font-semibold text-amber-700">unconfirmed</span>
                  )}
                  {!s.active && <span className="ml-2 text-[11px] font-semibold text-brand">disabled</span>}
                </Cell>
                <Cell>
                  <span className="block">{s.email}</span>
                  {s.phone && <span className="block text-[12px] text-ink-muted">{s.phone}</span>}
                </Cell>
                <Cell className="text-ink-muted">{s.country || "—"}</Cell>
                <Cell>
                  {s._count.applications}
                  <span className="text-[12px] text-ink-muted"> · {s._count.documents} docs</span>
                </Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(s.createdAt)}</Cell>
                <Cell>
                  <Link href={`/admin/students/${s.id}`} className="text-[13px] font-semibold text-brand">
                    Open
                  </Link>
                </Cell>
              </tr>
            ))}
          </Table>
          <Pager meta={meta} onPage={(p) => load(p, search)} />
        </>
      )}
    </>
  );
}
