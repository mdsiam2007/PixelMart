"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, Check, X } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  Avatar, ErrorState, Pagination, ReasonForm, StatusBadge, TableSkeleton, asArray, idOf, text,
} from "@/components/dashboard-widgets";
import { Badge, EmptyState } from "@/components/ui";
import { apiData, errorMessage, queryString } from "@/lib/api";
import { dateText } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const STATUSES = ["pending", "approved", "rejected", ""] as const;

function StatusTabs({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Status filter">
      {STATUSES.map((status) => (
        <button
          key={status || "all"}
          type="button"
          role="tab"
          aria-selected={value === status}
          onClick={() => onChange(status)}
          className={`rounded-full px-4 py-2 text-sm font-extrabold capitalize transition ${
            value === status ? "bg-ink text-white" : "bg-white text-slate-600 ring-1 ring-ink/10 hover:text-ink"
          }`}
        >
          {status || "All"}
        </button>
      ))}
    </div>
  );
}

function DecisionButtons({
  busy,
  onApprove,
  onRejectClick,
}: {
  busy: boolean;
  onApprove: () => void;
  onRejectClick: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={onApprove}
        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-4 py-2 text-sm font-extrabold text-emerald-700 transition hover:bg-emerald-200 disabled:opacity-50"
      >
        <Check className="h-4 w-4" /> Approve
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onRejectClick}
        className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-4 py-2 text-sm font-extrabold text-red-700 transition hover:bg-red-200 disabled:opacity-50"
      >
        <X className="h-4 w-4" /> Reject
      </button>
    </div>
  );
}

function ApplicationsTab() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("pending");
  const { data, meta, error, loading, reload } = useApi<AnyRecord[]>(
    `/admin/sellers${queryString({ status, page, limit: 10 })}`, { requireRole: "admin" }
  );
  const sellers = asArray<AnyRecord>(data);
  const [acting, setActing] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  async function decide(user: AnyRecord, decision: "approved" | "rejected", rejectionReason?: string) {
    setActing(idOf(user));
    try {
      await apiData(`/admin/sellers/${idOf(user)}/application`, {
        method: "PATCH",
        body: JSON.stringify({ decision, ...(rejectionReason ? { rejectionReason } : {}) }),
      });
      toast.success(decision === "approved" ? "Seller application approved" : "Seller application rejected");
      setRejectingId(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setActing(null);
    }
  }

  return (
    <div>
      <StatusTabs value={status} onChange={(value) => { setStatus(value); setPage(1); }} />
      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && sellers.length === 0 && (
        <EmptyState title="No seller applications" message={`There are no ${status || ""} seller applications right now.`} />
      )}
      {!loading && !error && sellers.length > 0 && (
        <>
          <div className="space-y-4">
            {sellers.map((user) => {
              const application = (user.sellerApplication ?? {}) as AnyRecord;
              const appStatus = text(application.status, status || "pending");
              return (
                <article key={idOf(user)} className="rounded-3xl border border-ink/[0.06] bg-white p-5 shadow-[0_12px_35px_rgba(22,20,43,0.05)]">
                  <div className="flex flex-wrap items-start gap-4">
                    <Avatar src={(user.profileImage ?? user.image) as string | undefined} name={text(user.name, "")} className="h-14 w-14 text-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-extrabold text-ink">
                        {text(application.storeName, text(user.name))}
                        <StatusBadge status={appStatus} />
                      </p>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {text(user.name)} · {text(user.email)}
                        {application.createdAt ? ` · applied ${dateText(application.createdAt as string)}` : ""}
                      </p>
                      {application.storeDescription && (
                        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{text(application.storeDescription)}</p>
                      )}
                      {application.experience && (
                        <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
                          <span className="font-bold text-ink">Experience:</span> {text(application.experience)}
                        </p>
                      )}
                      {application.portfolioUrl && (
                        <a href={text(application.portfolioUrl, "#")} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-bold text-violet hover:underline">
                          Portfolio
                        </a>
                      )}
                      {application.rejectionReason && appStatus === "rejected" && (
                        <p className="mt-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">Rejection reason: {text(application.rejectionReason)}</p>
                      )}
                    </div>
                    <Link href={`/sellers/${idOf(user)}`} className="text-sm font-extrabold text-violet hover:underline">
                      Public profile
                    </Link>
                  </div>
                  {appStatus === "pending" && (
                    <div className="mt-4">
                      <DecisionButtons
                        busy={acting === idOf(user)}
                        onApprove={() => {
                          if (window.confirm(`Approve ${text(user.name)} as a seller?`)) void decide(user, "approved");
                        }}
                        onRejectClick={() => setRejectingId(rejectingId === idOf(user) ? null : idOf(user))}
                      />
                      {rejectingId === idOf(user) && (
                        <ReasonForm
                          label="Rejection reason (shown to the applicant)"
                          placeholder="e.g. Portfolio link does not show original work…"
                          submitLabel="Reject application"
                          busy={acting === idOf(user)}
                          onCancel={() => setRejectingId(null)}
                          onSubmit={(reason) => decide(user, "rejected", reason)}
                        />
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <Pagination meta={meta} page={page} onPage={setPage} />
        </>
      )}
    </div>
  );
}

function VerificationsTab() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("pending");
  const { data, meta, error, loading, reload } = useApi<AnyRecord[]>(
    `/admin/sellers/verifications${queryString({ status, page, limit: 10 })}`, { requireRole: "admin" }
  );
  const rows = asArray<AnyRecord>(data);
  const [acting, setActing] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  async function decide(userId: string, decision: "approved" | "rejected", rejectionReason?: string) {
    setActing(userId);
    try {
      await apiData(`/admin/sellers/${userId}/verification`, {
        method: "PATCH",
        body: JSON.stringify({ decision, ...(rejectionReason ? { rejectionReason } : {}) }),
      });
      toast.success(decision === "approved" ? "Seller verified — badge granted" : "Verification rejected");
      setRejectingId(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setActing(null);
    }
  }

  return (
    <div>
      <StatusTabs value={status} onChange={(value) => { setStatus(value); setPage(1); }} />
      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && rows.length === 0 && (
        <EmptyState title="No verification requests" message={`There are no ${status || ""} verification requests right now.`} />
      )}
      {!loading && !error && rows.length > 0 && (
        <>
          <div className="space-y-4">
            {rows.map((row) => {
              const user = (row.user ?? row) as AnyRecord;
              const verification = (row.sellerVerification ?? row.verification ?? row) as AnyRecord;
              const userId = text(row.userId ?? user.id ?? user._id, "");
              const verificationStatus = text(verification.status, status || "pending");
              return (
                <article key={`${userId}-${idOf(row)}`} className="rounded-3xl border border-ink/[0.06] bg-white p-5 shadow-[0_12px_35px_rgba(22,20,43,0.05)]">
                  <div className="flex flex-wrap items-start gap-4">
                    <Avatar src={(user.profileImage ?? user.image) as string | undefined} name={text(user.name, "")} className="h-14 w-14 text-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-extrabold text-ink">
                        {text(user.name, "Seller")}
                        {verification.verifiedBadge ? (
                          <Badge tone="green"><BadgeCheck className="h-3.5 w-3.5" /> Verified</Badge>
                        ) : (
                          <StatusBadge status={verificationStatus} />
                        )}
                      </p>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {text(user.email)}
                        {verification.requestedAt || verification.createdAt
                          ? ` · requested ${dateText((verification.requestedAt ?? verification.createdAt) as string)}`
                          : ""}
                      </p>
                      {verification.info && (
                        <p className="mt-2 max-w-3xl whitespace-pre-line rounded-2xl bg-cream px-4 py-3 text-sm leading-6 text-slate-600">
                          {text(verification.info)}
                        </p>
                      )}
                      {verification.rejectionReason && verificationStatus === "rejected" && (
                        <p className="mt-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">Rejection reason: {text(verification.rejectionReason)}</p>
                      )}
                    </div>
                    {userId && (
                      <Link href={`/sellers/${userId}`} className="text-sm font-extrabold text-violet hover:underline">
                        Public profile
                      </Link>
                    )}
                  </div>
                  {verificationStatus === "pending" && userId && (
                    <div className="mt-4">
                      <DecisionButtons
                        busy={acting === userId}
                        onApprove={() => {
                          if (window.confirm(`Grant the verified badge to ${text(user.name, "this seller")}?`)) void decide(userId, "approved");
                        }}
                        onRejectClick={() => setRejectingId(rejectingId === userId ? null : userId)}
                      />
                      {rejectingId === userId && (
                        <ReasonForm
                          label="Rejection reason (shown to the seller)"
                          placeholder="e.g. Portfolio links could not be verified…"
                          submitLabel="Reject verification"
                          busy={acting === userId}
                          onCancel={() => setRejectingId(null)}
                          onSubmit={(reason) => decide(userId, "rejected", reason)}
                        />
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <Pagination meta={meta} page={page} onPage={setPage} />
        </>
      )}
    </div>
  );
}

export default function AdminSellersPage() {
  const [tab, setTab] = useState<"applications" | "verifications">("applications");
  return (
    <DashboardShell role="admin" title="Seller applications" subtitle="Approve new sellers and review verified-badge requests.">
      <div className="mb-6 inline-flex rounded-full bg-white p-1 ring-1 ring-ink/10" role="tablist" aria-label="Seller review type">
        {(
          [
            ["applications", "Applications"],
            ["verifications", "Verifications"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`rounded-full px-5 py-2.5 text-sm font-extrabold transition ${
              tab === value ? "bg-ink text-white" : "text-slate-600 hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "applications" ? <ApplicationsTab /> : <VerificationsTab />}
    </DashboardShell>
  );
}
