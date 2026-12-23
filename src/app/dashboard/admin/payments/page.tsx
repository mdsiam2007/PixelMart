"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  ErrorState, Pagination, SearchBox, StatusBadge, TableSkeleton, asArray, idOf, num, text, useDebouncedSearch,
} from "@/components/dashboard-widgets";
import { Badge, EmptyState, Select, TableWrap, tdClass, thClass } from "@/components/ui";
import { queryString } from "@/lib/api";
import { dateText, money, shortId } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function AdminPaymentsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [gateway, setGateway] = useState("");
  const { input, setInput, search } = useDebouncedSearch();

  const { data, meta, error, loading, reload } = useApi<AnyRecord[]>(
    `/admin/payments${queryString({ search, status, gateway, page, limit: 10 })}`, { requireRole: "admin" }
  );
  const payments = asArray<AnyRecord>(data);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <DashboardShell role="admin" title="Payments" subtitle="Gateway transactions and their validation results.">
      <div className="mb-6 flex flex-wrap gap-3">
        <SearchBox value={input} onChange={(value) => { setInput(value); setPage(1); }} placeholder="Search transaction or order id…" className="min-w-56 flex-1" />
        <Select value={status} aria-label="Filter by status" className="!w-auto" onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        <Select value={gateway} aria-label="Filter by gateway" className="!w-auto" onChange={(event) => { setGateway(event.target.value); setPage(1); }}>
          <option value="">All gateways</option>
          <option value="stripe">Stripe</option>
          <option value="sslcommerz">SSLCommerz</option>
        </Select>
      </div>

      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && payments.length === 0 && (
        <EmptyState title="No payments match" message="Try a different search, status or gateway filter." />
      )}
      {!loading && !error && payments.length > 0 && (
        <>
          <TableWrap>
            <thead>
              <tr>
                <th className={thClass}>Transaction</th>
                <th className={thClass}>Order</th>
                <th className={thClass}>Buyer</th>
                <th className={thClass}>Gateway</th>
                <th className={thClass}>Amount</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Validated</th>
                <th className={thClass}>Created</th>
                <th className={thClass}>Details</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => {
                const rowId = idOf(payment) || text(payment.transactionId, "");
                const expanded = expandedId === rowId;
                return [
                  <tr key={rowId} className="hover:bg-cream/60">
                    <td className={`${tdClass} max-w-44 truncate font-mono text-xs font-bold text-ink`} title={text(payment.transactionId)}>
                      {text(payment.transactionId)}
                    </td>
                    <td className={tdClass}>{shortId(text(payment.orderId, ""))}</td>
                    <td className={tdClass}>
                      <span className="block font-semibold text-ink">{text(payment.buyerName, "Buyer")}</span>
                      {payment.buyerEmail ? (
                        <span className="block max-w-44 truncate text-xs text-slate-500">{text(payment.buyerEmail)}</span>
                      ) : payment.buyerId ? (
                        <span className="block text-xs text-slate-500">{shortId(text(payment.buyerId, ""))}</span>
                      ) : null}
                    </td>
                    <td className={tdClass}><Badge tone="slate">{text(payment.gateway)}</Badge></td>
                    <td className={`${tdClass} font-extrabold text-ink`}>
                      {money(num(payment.amount), text(payment.currency, "USD"))}
                    </td>
                    <td className={tdClass}><StatusBadge status={payment.status as string} /></td>
                    <td className={tdClass}>{dateText(payment.validatedAt as string)}</td>
                    <td className={tdClass}>{dateText(payment.createdAt as string)}</td>
                    <td className={tdClass}>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setExpandedId(expanded ? null : rowId)}
                        className="inline-flex items-center gap-1 rounded-full bg-cream px-3.5 py-2 text-xs font-extrabold text-slate-700 transition hover:text-violet"
                      >
                        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {expanded ? "Hide" : "Gateway data"}
                      </button>
                    </td>
                  </tr>,
                  expanded ? (
                    <tr key={`${rowId}-details`}>
                      <td className={tdClass} colSpan={9}>
                        <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                          Sanitized gateway validation data
                        </p>
                        <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-2xl bg-ink p-4 font-mono text-xs leading-5 text-cream">
                          {payment.gatewayValidationData
                            ? JSON.stringify(payment.gatewayValidationData, null, 2)
                            : "No validation data stored for this payment."}
                        </pre>
                      </td>
                    </tr>
                  ) : null,
                ];
              })}
            </tbody>
          </TableWrap>
          <Pagination meta={meta} page={page} onPage={setPage} />
        </>
      )}
    </DashboardShell>
  );
}
