"use client";

import { useState } from "react";
import { apiMe, ApiError } from "@/lib/auth-client";
import { Alert, inputClass } from "@/components/form";
import { List, ListState, Row, StatusPill, formatDate, useApiData } from "@/components/dashboard/data";

export type ServiceKind = "ACCOMMODATION" | "INSURANCE" | "FOREX" | "TRAVEL" | "LOAN" | "VISA" | "OTHER";

export const SERVICE_LABELS: Record<ServiceKind, string> = {
  ACCOMMODATION: "Accommodation",
  INSURANCE: "Insurance",
  FOREX: "Money transfer",
  TRAVEL: "Travel",
  LOAN: "Education loan",
  VISA: "Visa",
  OTHER: "Something else",
};

type Request = {
  id: number;
  kind: ServiceKind;
  details?: string | null;
  status: string;
  response?: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * Service requests, either all of them or one kind.
 *
 * The loans page is the same thing narrowed to LOAN: a student thinking about
 * money should not have to pick their request out of a list that also holds
 * travel and insurance.
 */
export default function ServiceRequests({
  only,
  prompt,
  placeholder,
  emptyTitle,
  emptyBody,
}: {
  only?: ServiceKind;
  prompt: string;
  placeholder: string;
  emptyTitle: string;
  emptyBody: string;
}) {
  const state = useApiData<{ requests: Request[] }>("/services");
  const [kind, setKind] = useState<ServiceKind>(only ?? "ACCOMMODATION");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const visible = (rs: Request[]) => (only ? rs.filter((r) => r.kind === only) : rs);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSent(false);
    setBusy(true);
    try {
      await apiMe("/services", { method: "POST", body: { kind, details } });
      setDetails("");
      setSent(true);
      await state.reload();
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="mt-8 rounded-2xl border border-line bg-paper p-6">
        <h2 className="font-display text-lg font-medium text-navy">{prompt}</h2>
        <form onSubmit={submit} className="mt-4 space-y-4">
          {!only && (
            <div>
              <label htmlFor="kind" className="mb-1.5 block text-[14px] font-medium text-navy">
                What do you need help with?
              </label>
              <select
                id="kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as ServiceKind)}
                className={inputClass}
              >
                {(Object.keys(SERVICE_LABELS) as ServiceKind[]).map((k) => (
                  <option key={k} value={k}>
                    {SERVICE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="details" className="mb-1.5 block text-[14px] font-medium text-navy">
              Tell us a little about it
            </label>
            <textarea
              id="details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
              required
              placeholder={placeholder}
              className={`${inputClass} resize-y`}
            />
          </div>
          {error && <Alert kind="error">{error}</Alert>}
          {sent && <Alert kind="success">Sent. A counsellor will come back to you, usually within a working day.</Alert>}
          <button type="submit" disabled={busy || !details.trim()} className="btn-primary disabled:opacity-50">
            {busy ? "Sending…" : "Send request"}
          </button>
        </form>
      </section>

      <ListState
        state={state}
        isEmpty={(d) => visible(d.requests).length === 0}
        empty={{ title: emptyTitle, body: emptyBody }}
        rows={2}
      >
        {(d) => (
          <List>
            {visible(d.requests).map((r) => (
              <Row key={r.id}>
                <div className="flex flex-wrap items-center gap-3">
                  <StatusPill status={r.status} />
                  {!only && <span className="text-[13px] text-ink-soft">{SERVICE_LABELS[r.kind] ?? r.kind}</span>}
                  {formatDate(r.createdAt) && <span className="text-[13px] text-ink-soft">Asked {formatDate(r.createdAt)}</span>}
                </div>
                {r.details && <p className="measure mt-2 text-[14.5px] leading-relaxed text-ink">{r.details}</p>}
                {r.response && (
                  <p className="measure mt-3 rounded-lg bg-paper px-4 py-3 text-[14px] leading-relaxed text-ink-muted">
                    <span className="font-medium text-navy">Reply: </span>
                    {r.response}
                  </p>
                )}
              </Row>
            ))}
          </List>
        )}
      </ListState>
    </>
  );
}
