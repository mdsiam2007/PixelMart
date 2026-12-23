"use client";

import Link from "next/link";
import { useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { ErrorState, Pagination, TableSkeleton, Thumb, asArray, idOf, num, text } from "@/components/dashboard-widgets";
import { ArrowLink, Badge, EmptyState, TableWrap, tdClass, thClass } from "@/components/ui";
import { queryString } from "@/lib/api";
import { dateText, money, shortId } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function SellerSalesPage() {
  const [page, setPage] = useState(1);
  const { data, meta, error, loading, reload } = useApi<AnyRecord[]>(`/seller/sales${queryString({ page, limit: 10 })}`, { requireRole: "seller" });
  const sales = asArray<AnyRecord>(data);
  const pageGross = sales.reduce((sum, sale) => sum + num(sale.grossSale), 0);
  const pageNet = sales.reduce((sum, sale) => sum + num(sale.netEarnings), 0);

  return (
    <DashboardShell role="seller" title="Sales" subtitle="Every paid sale of your products, with commission breakdown.">
      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && sales.length === 0 && (
        <EmptyState
          title="No sales yet"
          message="Paid orders containing your products will appear here line by line."
          action={<ArrowLink href="/dashboard/seller/products/add">Add a product</ArrowLink>}
        />
      )}
      {!loading && !error && sales.length > 0 && (
        <>
          <div className="mb-5 flex flex-wrap gap-3 text-sm">
            <p className="rounded-full bg-white px-4 py-2 font-bold text-slate-600 ring-1 ring-ink/[0.06]">
              This page gross <span className="font-extrabold text-ink">{money(pageGross)}</span>
            </p>
            <p className="rounded-full bg-white px-4 py-2 font-bold text-slate-600 ring-1 ring-ink/[0.06]">
              This page net <span className="font-extrabold text-emerald-700">{money(pageNet)}</span>
            </p>
          </div>
          <TableWrap>
            <thead>
              <tr>
                <th className={thClass}>Product</th>
                <th className={thClass}>Order</th>
                <th className={thClass}>Date</th>
                <th className={thClass}>Qty</th>
                <th className={thClass}>Gross</th>
                <th className={thClass}>Commission</th>
                <th className={thClass}>Net earnings</th>
                <th className={thClass}>Gateway</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((sale, index) => {
                const product = (sale.product ?? {}) as AnyRecord;
                const productId = text(sale.productId ?? product.id ?? product._id, "");
                return (
                  <tr key={`${text(sale.orderId, "")}-${productId}-${index}`} className="hover:bg-cream/60">
                    <td className={tdClass}>
                      <div className="flex items-center gap-3">
                        <Thumb src={(product.thumbnailUrl ?? sale.thumbnailUrl) as string | undefined} alt={text(product.name ?? sale.title, "Product")} className="h-11 w-14" />
                        {productId ? (
                          <Link href={`/products/${productId}`} className="font-bold text-ink hover:text-violet">
                            {text(product.name ?? sale.title, "Digital product")}
                          </Link>
                        ) : (
                          <span className="font-bold text-ink">{text(product.name ?? sale.title, "Digital product")}</span>
                        )}
                      </div>
                    </td>
                    <td className={tdClass}>{shortId(text(sale.orderId, "") || idOf(sale))}</td>
                    <td className={tdClass}>{dateText(sale.purchaseDate as string)}</td>
                    <td className={tdClass}>{num(sale.quantity) || 1}</td>
                    <td className={`${tdClass} font-bold text-ink`}>{money(num(sale.grossSale))}</td>
                    <td className={tdClass}>−{money(num(sale.commission))}</td>
                    <td className={`${tdClass} font-extrabold text-emerald-700`}>{money(num(sale.netEarnings))}</td>
                    <td className={tdClass}><Badge tone="slate">{text(sale.gateway)}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
          <Pagination meta={meta} page={page} onPage={setPage} />
        </>
      )}
    </DashboardShell>
  );
}
