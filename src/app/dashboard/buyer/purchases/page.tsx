"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  ErrorState, OrderDetailModal, OrderItems, Pagination, Panel, StatusBadge, TableSkeleton, asArray, idOf, num,
} from "@/components/dashboard-widgets";
import { ArrowLink, EmptyState, SecondaryButton, TableWrap, tdClass, thClass } from "@/components/ui";
import { queryString } from "@/lib/api";
import { dateText, money, shortId } from "@/lib/format";
import type { Order } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const PAGE_SIZE = 10;

export default function BuyerPurchasesPage() {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const { data, meta, error, loading, reload } = useApi<Order[]>(`/buyer/purchases${queryString({ page, limit: PAGE_SIZE })}`, { requireRole: "buyer" });
  const orders = asArray<Order>(data);

  return (
    <DashboardShell role="buyer" title="My purchases" subtitle="Every order you placed, with downloads for paid products.">
      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && orders.length === 0 && (
        <EmptyState
          title="No purchases yet"
          message="Your orders will show up here as soon as you check out."
          action={<ArrowLink href="/explore">Browse products</ArrowLink>}
        />
      )}
      {!loading && !error && orders.length > 0 && (
        <>
          <div className="space-y-5">
            {orders.map((order) => (
              <Panel
                key={idOf(order)}
                title={`Order ${shortId(idOf(order))}`}
                subtitle={`${dateText(order.createdAt)} · ${money(num(order.finalAmount), order.currency || "USD")}${order.gateway ? ` · ${order.gateway}` : ""}`}
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={order.paymentStatus} />
                    <StatusBadge status={order.orderStatus} />
                    <SecondaryButton type="button" onClick={() => setSelected(idOf(order))}>
                      <Eye className="h-4 w-4" /> Details
                    </SecondaryButton>
                  </div>
                }
              >
                <OrderItems order={order} downloadable />
                {order.paymentStatus !== "paid" && (
                  <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
                    Downloads unlock once this payment is confirmed as paid.
                  </p>
                )}
              </Panel>
            ))}
          </div>

          <details className="mt-6">
            <summary className="cursor-pointer text-sm font-extrabold text-violet">Compact order table</summary>
            <div className="mt-3">
              <TableWrap>
                <thead>
                  <tr>
                    <th className={thClass}>Order</th>
                    <th className={thClass}>Date</th>
                    <th className={thClass}>Items</th>
                    <th className={thClass}>Gateway</th>
                    <th className={thClass}>Payment</th>
                    <th className={thClass}>Total</th>
                    <th className={thClass}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={idOf(order)} className="hover:bg-cream/60">
                      <td className={`${tdClass} font-bold text-ink`}>{shortId(idOf(order))}</td>
                      <td className={tdClass}>{dateText(order.createdAt)}</td>
                      <td className={tdClass}>{asArray(order.items).length}</td>
                      <td className={`${tdClass} capitalize`}>{order.gateway || "—"}</td>
                      <td className={tdClass}><StatusBadge status={order.paymentStatus} /></td>
                      <td className={`${tdClass} font-extrabold text-ink`}>{money(num(order.finalAmount))}</td>
                      <td className={tdClass}>
                        <button type="button" onClick={() => setSelected(idOf(order))} className="font-extrabold text-violet hover:underline">
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </div>
          </details>

          <Pagination meta={meta} page={page} onPage={setPage} />
        </>
      )}
      <OrderDetailModal orderId={selected} downloadable onClose={() => setSelected(null)} />
    </DashboardShell>
  );
}
