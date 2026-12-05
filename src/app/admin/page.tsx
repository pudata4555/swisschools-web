"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, formatDate, humanise, type AdminApplication } from "@/lib/admin-api";
import { ErrorNote, Loading, PageHead, StatusTag, Table, Cell, Empty } from "@/components/admin/ui";

type Summary = {
  counts: {
    students: number;
    pendingDocuments: number;
    openServices: number;
    newEnquiries: number;
    applications: Record<string, number>;
  };
  recentApplications: Pick<AdminApplication, "id" | "reference" | "status" | "updatedAt" | "student" | "programme">[];
};

export default function AdminDashboard() {
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi<Summary>("/summary")
      .then(setData)
      .catch((err) => setError((err as Error).message));
  }, []);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;

  const totalApplications = Object.values(data.counts.applications).reduce((a, b) => a + b, 0);

  const tiles = [
    { label: "Students", value: data.counts.students, href: "/admin/students" },
    { label: "Applications", value: totalApplications, href: "/admin/applications" },
    { label: "Documents to review", value: data.counts.pendingDocuments, href: "/admin/documents?status=PENDING" },
    { label: "Open service requests", value: data.counts.openServices, href: "/admin/services" },
    { label: "New enquiries", value: data.counts.newEnquiries, href: "/admin/enquiries" },
  ];

  const byStatus = Object.entries(data.counts.applications).sort((a, b) => b[1] - a[1]);

  return (
    <>
      <PageHead title="Dashboard" intro="Where everything stands across students, applications and requests." />

      <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="group border-t-2 border-navy pt-4">
            <span className="block font-display text-3xl font-bold text-navy group-hover:text-brand">{t.value}</span>
            <span className="mt-1 block text-[13px] text-ink-muted">{t.label}</span>
          </Link>
        ))}
      </div>

      {byStatus.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-lg font-bold text-navy">Applications by stage</h2>
          <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
            {byStatus.map(([status, count]) => (
              <li key={status}>
                <Link href={`/admin/applications?status=${status}`} className="flex items-baseline gap-2">
                  <span className="font-display text-xl font-bold text-navy">{count}</span>
                  <span className="text-[13px] text-ink-muted">{humanise(status)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="font-display text-lg font-bold text-navy">Recently updated applications</h2>
        {data.recentApplications.length === 0 ? (
          <Empty>No applications yet. They will appear here as students apply.</Empty>
        ) : (
          <Table head={["Reference", "Student", "Programme", "Status", "Updated"]}>
            {data.recentApplications.map((a) => (
              <tr key={a.id}>
                <Cell>
                  <Link href={`/admin/applications/${a.id}`} className="font-semibold text-navy hover:text-brand">
                    {a.reference}
                  </Link>
                </Cell>
                <Cell>{a.student.fullName}</Cell>
                <Cell>
                  {a.programme.name}
                  <span className="block text-[12px] text-ink-muted">{a.programme.university.name}</span>
                </Cell>
                <Cell><StatusTag value={a.status} /></Cell>
                <Cell className="whitespace-nowrap text-ink-muted">{formatDate(a.updatedAt)}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </section>
    </>
  );
}
