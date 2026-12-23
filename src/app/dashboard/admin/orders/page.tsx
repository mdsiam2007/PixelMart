"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  ErrorState, OrderDetailModal, Pagination, SearchBox, StatusBadge, TableSkeleton, asArray, idOf, num, text,
  useDebouncedSearch,
} from "@/components/dashboard-widgets";
import { Badge, EmptyState, Select, TableWrap, tdClass, thClass } from "@/components/ui";
import { queryString } from "@/lib/api";
import { dateText, money, shortId } from "@/lib/format";
import type { Order } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function AdminOrdersPage() {
  const [page, setPage] = useState(1);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const { input, setInput, search } = useDebouncedSearch();

  const { data, meta, error, loading, reload } = useApi<Order[]>(
    `/admin/orders${queryString({ search, paymentStatus, orderStatus, page, limit: 10 })}`, { requireRole: "admin" }
  );
  const orders = asArray<Order>(data);
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <DashboardShell role="admin" title="Orders" subtitle="Every marketplace order, filterable by payment and order status.">
      <div className="mb-6 flex flex-wrap gap-3">
        <SearchBox value={input} onChange={(value) => { setInput(value); setPage(1); }} placeholder="Search order id, buyer…" className="min-w-56 flex-1" />
        <Select value={paymentStatus} aria-label="Filter by payment status" className="!w-auto" onChange={(event) => { setPaymentStatus(event.target.value); setPage(1); }}>
          <option value="">All payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        <Select value={orderStatus} aria-label="Filter by order status" className="!w-auto" onChange={(event) => { setOrderStatus(event.target.value); setPage(1); }}>
          <option value="">All order statuses</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </Select>
      </div>

      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && orders.length === 0 && (
        <EmptyState title="No orders match" message="Try a different search or status filter." />
      )}
      {!loading && !error && orders.length > 0 && (
        <>
          <TableWrap>
            <thead>
              <tr>
                <th className={thClass}>Order</th>
                <th className={thClass}>Buyer</th>
                <th className={thClass}>Items</th>
                <th className={thClass}>Date</th>
                <th className={thClass}>Gateway</th>
                <th className={thClass}>Payment</th>
                <th className={thClass}>Order status</th>
                <th className={thClass}>Total</th>
                <th className={thClass}>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={idOf(order)} className="hover:bg-cream/60">
                  <td className={`${tdClass} font-bold text-ink`}>{shortId(idOf(order))}</td>
                  <td className={tdClass}>
                    <span className="block font-semibold text-ink">{text(order.buyerName, "Buyer")}</span>
                    {order.buyerEmail && <span className="block max-w-48 truncate text-xs text-slate-500">{order.buyerEmail}</span>}
                  </td>
                  <td className={tdClass}>
                    {asArray(order.items).length}
                    {order.couponCode && <span className="block text-xs text-slate-500">Coupon {order.couponCode}</span>}
                  </td>
                  <td className={tdClass}>{dateText(order.createdAt)}</td>
                  <td className={tdClass}><Badge tone="slate">{text(order.gateway)}</Badge></td>
                  <td className={tdClass}><StatusBadge status={order.paymentStatus} /></td>
                  <td className={tdClass}><StatusBadge status={order.orderStatus} /></td>
                  <td className={`${tdClass} font-extrabold text-ink`}>{money(num(order.finalAmount), order.currency || "USD")}</td>
                  <td className={tdClass}>
                    <button
                      type="button"
                      onClick={() => setSelected(idOf(order))}
                      className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-2 text-xs font-extrabold text-slate-700 transition hover:text-violet"
                    >
                      <Eye className="h-3.5 w-3.5" /> Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination meta={meta} page={page} onPage={setPage} />
        </>
      )}

      <OrderDetailModal
        orderId={selected}
        endpoint={(id) => `/admin/orders/${id}`}
        onClose={() => setSelected(null)}
      />
    </DashboardShell>
  );
}
