"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cell, ErrorNote, Loading, PageHead, StatusTag, Table } from "@/components/admin/ui";
import { loadProfile, type Profile } from "./data";

export default function InstitutionHome() {
  const [d, setD] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { loadProfile().then(setD).catch((e) => setError((e as Error).message)); }, []);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!d) return <Loading />;
  const apps = d.applications;
  const waiting = (apps.SUBMITTED ?? 0) + (apps.UNDER_REVIEW ?? 0) + (apps.DOCUMENTS_REQUESTED ?? 0);
  return (
    <div>
      <PageHead title={d.university.name} intro="Keep your page and programmes up to date, and record decisions on the applications SwisSchools sends you.">
        <a href={`/universities/${d.university.slug}`} target="_blank" rel="noreferrer" className="rounded-md border border-line px-4 py-2 text-[14px] text-navy">View public page</a>
      </PageHead>
      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        {[["Programmes listed", d.programmes.filter((p) => p.active).length], ["Applications waiting", waiting], ["Offers made", (apps.OFFER_RECEIVED ?? 0) + (apps.OFFER_ACCEPTED ?? 0) + (apps.ENROLLED ?? 0)]].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-line bg-white p-5">
            <dt className="text-[13px] text-ink-muted">{k}</dt>
            <dd className="mt-1 font-display text-3xl font-bold text-navy">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/institution/applications" className="rounded-md bg-navy px-4 py-2 text-[14px] font-semibold text-white">Review applications</Link>
        <Link href="/institution/profile" className="rounded-md border border-line px-4 py-2 text-[14px] text-navy">Edit university page</Link>
        <Link href="/institution/programmes" className="rounded-md border border-line px-4 py-2 text-[14px] text-navy">Edit programmes</Link>
      </div>
      <h2 className="mt-10 text-[16px] font-semibold text-navy">Your proposed changes</h2>
      {d.edits.length === 0 ? <p className="mt-3 text-[14px] text-ink-muted">None yet. Changes you send go to SwisSchools for approval before they go live.</p> : (
        <Table head={["Change", "Sent", "Status", "Note"]}>
          {d.edits.map((e) => (
            <tr key={e.id}>
              <Cell>{e.entity === "UNIVERSITY" ? "University page" : e.entityId ? d.programmes.find((p) => p.id === e.entityId)?.name ?? `Programme #${e.entityId}` : "New programme"}</Cell>
              <Cell className="text-ink-muted">{new Date(e.createdAt).toLocaleDateString("en-GB")}</Cell>
              <Cell><StatusTag value={e.status} /></Cell>
              <Cell className="text-ink-muted">{e.note || "—"}</Cell>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
