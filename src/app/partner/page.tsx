"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { portalApi } from "@/components/PortalShell";
import { Cell, ErrorNote, Loading, PageHead, StatusTag, Table } from "@/components/admin/ui";

type Summary = {
  agency: { name: string; city: string | null } | null;
  students: number;
  applications: Record<string, number>;
  recent: { id: number; reference: string; status: string; updatedAt: string; student: { id: number; fullName: string }; programme: { name: string; university: { name: string } } }[];
};

export default function PartnerHome() {
  const [d, setD] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { portalApi<Summary>("partner", "/summary").then(setD).catch((e) => setError((e as Error).message)); }, []);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!d) return <Loading />;
  const total = Object.values(d.applications).reduce((a, b) => a + b, 0);
  const offers = (d.applications.OFFER_RECEIVED ?? 0) + (d.applications.OFFER_ACCEPTED ?? 0) + (d.applications.ENROLLED ?? 0);
  return (
    <div>
      <PageHead title={d.agency?.name ?? "Your agency"} intro="Register your students, apply for them, and follow every application to a decision.">
        <Link href="/partner/students" className="rounded-md bg-navy px-4 py-2 text-[14px] font-semibold text-white">Add a student</Link>
      </PageHead>
      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        {[["Students", d.students], ["Applications", total], ["Offers", offers]].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-line bg-white p-5">
            <dt className="text-[13px] text-ink-muted">{k}</dt>
            <dd className="mt-1 font-display text-3xl font-bold text-navy">{v}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-10 text-[16px] font-semibold text-navy">Latest updates</h2>
      {d.recent.length === 0 ? (
        <p className="mt-3 text-[14px] text-ink-muted">No applications yet. Add a student, then apply from their page.</p>
      ) : (
        <Table head={["Student", "Programme", "Status", "Updated"]}>
          {d.recent.map((a) => (
            <tr key={a.id}>
              <Cell><Link href={`/partner/students/${a.student.id}`} className="font-semibold text-navy hover:text-brand">{a.student.fullName}</Link></Cell>
              <Cell>{a.programme.name}<p className="text-[12.5px] text-ink-muted">{a.programme.university.name}</p></Cell>
              <Cell><StatusTag value={a.status} /></Cell>
              <Cell className="text-ink-muted">{new Date(a.updatedAt).toLocaleDateString("en-GB")}</Cell>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
