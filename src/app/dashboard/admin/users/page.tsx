"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  Avatar, ErrorState, Modal, Pagination, SearchBox, StatusBadge, TableSkeleton, asArray, idOf, text,
  useDebouncedSearch,
} from "@/components/dashboard-widgets";
import { Badge, EmptyState, LoadingState, Select, TableWrap, tdClass, thClass } from "@/components/ui";
import { apiData, errorMessage, queryString } from "@/lib/api";
import { dateText } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function AdminUsersPage() {
  const [page, setPage] = useState(1);
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const { input, setInput, search } = useDebouncedSearch();

  const { data, meta, error, loading, reload } = useApi<AnyRecord[]>(
    `/admin/users${queryString({ search, role, status, page, limit: 10 })}`, { requireRole: "admin" }
  );
  const users = asArray<AnyRecord>(data);
  const [acting, setActing] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = useApi<AnyRecord>(detailId ? `/admin/users/${detailId}` : null, { requireRole: "admin" });

  async function updateUser(user: AnyRecord, patch: { role?: string; status?: string }, confirmMessage: string) {
    if (!window.confirm(confirmMessage)) return;
    setActing(idOf(user));
    try {
      await apiData(`/admin/users/${idOf(user)}`, { method: "PATCH", body: JSON.stringify(patch) });
      toast.success("User updated");
      await reload();
      if (detailId === idOf(user)) await detail.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setActing(null);
    }
  }

  const detailUser = (detail.data?.user ?? detail.data ?? null) as AnyRecord | null;

  return (
    <DashboardShell role="admin" title="Users" subtitle="Search accounts, change roles and block or unblock users.">
      <div className="mb-6 flex flex-wrap gap-3">
        <SearchBox value={input} onChange={(value) => { setInput(value); setPage(1); }} placeholder="Search by name or email…" className="min-w-56 flex-1" />
        <Select value={role} aria-label="Filter by role" className="!w-auto" onChange={(event) => { setRole(event.target.value); setPage(1); }}>
          <option value="">All roles</option>
          <option value="buyer">Buyers</option>
          <option value="seller">Sellers</option>
          <option value="admin">Admins</option>
        </Select>
        <Select value={status} aria-label="Filter by status" className="!w-auto" onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </Select>
      </div>

      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && users.length === 0 && (
        <EmptyState title="No users match" message="Try a different search, role or status filter." />
      )}
      {!loading && !error && users.length > 0 && (
        <>
          <TableWrap>
            <thead>
              <tr>
                <th className={thClass}>User</th>
                <th className={thClass}>Role</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Joined</th>
                <th className={thClass}>Change role</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={idOf(user)} className="hover:bg-cream/60">
                  <td className={tdClass}>
                    <div className="flex items-center gap-3">
                      <Avatar src={(user.profileImage ?? user.image) as string | undefined} name={text(user.name, "")} />
                      <div className="min-w-0">
                        <p className="font-bold text-ink">{text(user.name)}</p>
                        <p className="max-w-56 truncate text-xs text-slate-500">{text(user.email)}</p>
                      </div>
                    </div>
                  </td>
                  <td className={tdClass}><Badge tone={user.role === "admin" ? "coral" : user.role === "seller" ? "violet" : "slate"}>{text(user.role)}</Badge></td>
                  <td className={tdClass}><StatusBadge status={user.status as string} /></td>
                  <td className={tdClass}>{dateText(user.createdAt as string)}</td>
                  <td className={tdClass}>
                    <Select
                      value={text(user.role, "buyer")}
                      aria-label={`Change role for ${text(user.name)}`}
                      className="!w-32 !py-2"
                      disabled={acting === idOf(user)}
                      onChange={(event) =>
                        updateUser(user, { role: event.target.value }, `Change ${text(user.name)}'s role to ${event.target.value}?`)
                      }
                    >
                      <option value="buyer">Buyer</option>
                      <option value="seller">Seller</option>
                      <option value="admin">Admin</option>
                    </Select>
                  </td>
                  <td className={tdClass}>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailId(idOf(user))}
                        className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-2 text-xs font-extrabold text-slate-700 transition hover:text-violet"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                      {user.status === "blocked" ? (
                        <button
                          type="button"
                          disabled={acting === idOf(user)}
                          onClick={() => updateUser(user, { status: "active" }, `Unblock ${text(user.name)}? They will be able to sign in again.`)}
                          className="rounded-full bg-emerald-100 px-3.5 py-2 text-xs font-extrabold text-emerald-700 transition hover:bg-emerald-200 disabled:opacity-50"
                        >
                          Unblock
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={acting === idOf(user)}
                          onClick={() => updateUser(user, { status: "blocked" }, `Block ${text(user.name)}? They will lose access immediately.`)}
                          className="rounded-full bg-red-100 px-3.5 py-2 text-xs font-extrabold text-red-700 transition hover:bg-red-200 disabled:opacity-50"
                        >
                          Block
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination meta={meta} page={page} onPage={setPage} />
        </>
      )}

      <Modal open={Boolean(detailId)} title="User details" onClose={() => setDetailId(null)}>
        {detail.loading && <LoadingState label="Loading user…" />}
        {!detail.loading && detail.error && <ErrorState message={detail.error} onRetry={detail.reload} />}
        {!detail.loading && !detail.error && detailUser && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar src={(detailUser.profileImage ?? detailUser.image) as string | undefined} name={text(detailUser.name, "")} className="h-16 w-16 text-xl" />
              <div>
                <p className="text-lg font-extrabold text-ink">{text(detailUser.name)}</p>
                <p className="break-all text-sm text-slate-500">{text(detailUser.email)}</p>
                <div className="mt-2 flex gap-2">
                  <Badge>{text(detailUser.role)}</Badge>
                  <StatusBadge status={detailUser.status as string} />
                </div>
              </div>
            </div>
            <dl className="grid gap-x-6 gap-y-3 rounded-2xl bg-cream p-4 text-sm sm:grid-cols-2">
              {(
                [
                  ["User id", idOf(detailUser)],
                  ["Phone", text(detailUser.phone)],
                  ["Joined", dateText(detailUser.createdAt as string)],
                  ["Updated", dateText(detailUser.updatedAt as string)],
                  ["Store", text((detailUser.sellerApplication as AnyRecord | undefined)?.storeName ?? detailUser.storeName)],
                  ["Bio", text(detailUser.bio)],
                ] as Array<[string, string]>
              ).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{label}</dt>
                  <dd className="mt-1 break-all font-semibold text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
}
