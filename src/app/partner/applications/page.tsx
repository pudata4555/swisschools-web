"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { portalApi } from "@/components/PortalShell";
import { Cell, Empty, ErrorNote, Loading, PageHead, Pager, StatusTag, Table } from "@/components/admin/ui";

type A = { id: number; reference: string; status: string; intake: string | null; updatedAt: string; student: { id: number; fullName: string }; programme: { name: string; university: { name: string } } };

export default function PartnerApplications() {
  const [items, setItems] = useState<A[] | null>(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, perPage: 25 });
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    portalApi<{ items: A[]; meta: typeof meta }>("partner", `/applications?page=${page}`).then((d) => { setItems(d.items); setMeta(d.meta); }).catch((e) => setError((e as Error).message));
  }, [page]);
  return (
    <div>
      <PageHead title="Applications" intro="Every application for your students, latest first." />
      {error && <ErrorNote>{error}</ErrorNote>}
      {!items ? (!error && <Loading />) : items.length === 0 ? <Empty>No applications yet.</Empty> : (
        <>
          <Table head={["Reference", "Student", "Programme", "Intake", "Status", "Updated"]}>
            {items.map((a) => (
              <tr key={a.id}>
                <Cell className="font-mono text-[13px]">{a.reference}</Cell>
                <Cell><Link href={`/partner/students/${a.student.id}`} className="font-semibold text-navy hover:text-brand">{a.student.fullName}</Link></Cell>
                <Cell>{a.programme.name}<p className="text-[12.5px] text-ink-muted">{a.programme.university.name}</p></Cell>
                <Cell>{a.intake || "—"}</Cell>
                <Cell><StatusTag value={a.status} /></Cell>
                <Cell className="text-ink-muted">{new Date(a.updatedAt).toLocaleDateString("en-GB")}</Cell>
              </tr>
            ))}
          </Table>
          <Pager meta={meta} onPage={setPage} />
        </>
      )}
    </div>
  );
}
