"use client";

import { useCallback, useEffect, useState } from "react";
import {
  adminApi,
  LEAD_STAGES,
  OPEN_STAGES,
  STAGE_LABELS,
  type Enquiry,
  type LeadStage,
  type Meta,
  type Person,
} from "@/lib/admin-api";
import { controlClass, Empty, ErrorNote, Loading, Pager, PageHead } from "@/components/admin/ui";
import LeadCard from "@/components/admin/LeadCard";
import { useAuth } from "@/components/AuthProvider";
import { isAdminRole } from "@/lib/roles";

type Counts = Record<LeadStage, number>;

export default function LeadsPage() {
  const [stage, setStage] = useState<string>("open");
  const [owner, setOwner] = useState<string>("");
  const [due, setDue] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Enquiry[] | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, perPage: 25 });
  const [staff, setStaff] = useState<Person[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [branch, setBranch] = useState<string>("");
  const [branches, setBranches] = useState<{ id: number; name: string; active: boolean }[]>([]);
  const [routing, setRouting] = useState<string | null>(null);
  const { student: account } = useAuth();
  const admin = account ? isAdminRole(account.role) : false;

  useEffect(() => {
    adminApi<{ people: Person[] }>("/counsellors")
      .then((d) => setStaff(d.people ?? []))
      .catch(() => setStaff([]));
  }, []);

  useEffect(() => {
    if (!admin) return;
    adminApi<{ branches: { id: number; name: string; active: boolean }[] }>("/lookups")
      .then((d) => setBranches(d.branches.filter((b) => b.active)))
      .catch(() => setBranches([]));
  }, [admin]);

  const load = useCallback(
    (page: number) => {
      setError(null);
      const qs = new URLSearchParams({ page: String(page) });
      if (stage === "open") qs.set("open", "1");
      else if (stage) qs.set("stage", stage);
      if (owner) qs.set("ownerId", owner);
      if (branch) qs.set("branchId", branch);
      if (due) qs.set("due", "1");
      if (q.trim()) qs.set("q", q.trim());

      adminApi<{ items: Enquiry[]; counts: Counts; meta: Meta }>(`/enquiries?${qs}`)
        .then((d) => {
          setItems(d.items);
          setCounts(d.counts);
          setMeta(d.meta);
        })
        .catch((err) => setError((err as Error).message));
    },
    [stage, owner, due, q, branch],
  );

  useEffect(() => {
    const t = setTimeout(() => load(1), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  async function routeUnassigned() {
    setRouting("Routing…");
    try {
      const d = await adminApi<{ checked: number; routed: number; assigned: number }>("/enquiries/route", { method: "POST" });
      setRouting(
        d.checked === 0
          ? "Every open lead already has a branch."
          : `${d.routed} of ${d.checked} open leads without a branch were routed; ${d.assigned} given to a counsellor.${d.routed < d.checked ? " The rest match no branch's areas and there is no default branch." : ""}`,
      );
      load(1);
    } catch (err) {
      setRouting((err as Error).message);
    }
  }

  const openTotal = counts ? OPEN_STAGES.reduce((n, s) => n + (counts[s] ?? 0), 0) : 0;

  return (
    <>
      <PageHead
        title="Leads"
        intro="Every enquiry, with the stage it is at, who owns it and what happens next. New enquiries go to a branch by the student's city or country, then to the counsellor there with the fewest open leads."
      />

      {counts && (
        <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4 lg:grid-cols-8">
          <button
            type="button"
            onClick={() => setStage("open")}
            className={`p-3 text-left transition-colors ${stage === "open" ? "bg-navy text-white" : "bg-white hover:bg-paper"}`}
          >
            <div className="font-display text-2xl font-light">{openTotal}</div>
            <div className="mt-0.5 text-[12px] opacity-80">Open</div>
          </button>
          {LEAD_STAGES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStage(s)}
              className={`p-3 text-left transition-colors ${stage === s ? "bg-navy text-white" : "bg-white hover:bg-paper"}`}
            >
              <div className="font-display text-2xl font-light">{counts[s] ?? 0}</div>
              <div className="mt-0.5 text-[12px] opacity-80">{STAGE_LABELS[s]}</div>
            </button>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, email or phone"
          className={`${controlClass} min-w-[16rem] flex-1`}
        />
        <select value={owner} onChange={(e) => setOwner(e.target.value)} className={controlClass}>
          <option value="">Anyone</option>
          <option value="none">Unassigned</option>
          {staff.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.fullName}
            </option>
          ))}
        </select>
        {admin && (
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className={controlClass} aria-label="Branch">
            <option value="">All branches</option>
            <option value="none">No branch</option>
            {branches.map((b) => (
              <option key={b.id} value={String(b.id)}>{b.name}</option>
            ))}
          </select>
        )}
        <label className="flex items-center gap-2 text-[14px] text-ink-muted">
          <input type="checkbox" checked={due} onChange={(e) => setDue(e.target.checked)} />
          Due or overdue
        </label>
        <span className="text-[13px] text-ink-soft">{meta.total} lead{meta.total === 1 ? "" : "s"}</span>
        {admin && branches.length > 0 && (
          <button type="button" onClick={routeUnassigned} className="btn-ghost ml-auto border border-line text-[13px]">
            Route leads without a branch
          </button>
        )}
      </div>
      {routing && <p role="status" className="mt-3 text-[13.5px] text-ink-muted">{routing}</p>}

      {error && <ErrorNote>{error}</ErrorNote>}
      {!items && !error && <Loading />}
      {items && items.length === 0 && <Empty>No leads match this view.</Empty>}

      {items && items.length > 0 && (
        <div className="mt-6 space-y-3">
          {items.map((lead) => (
            <LeadCard key={lead.id} lead={lead} staff={staff} branches={admin ? branches : []} onChanged={() => load(meta.page)} />
          ))}
        </div>
      )}

      <Pager meta={meta} onPage={load} />
    </>
  );
}
