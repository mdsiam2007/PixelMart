"use client";

import Link from "next/link";
import { BadgeCheck, Boxes, Clock3, Package, PlusCircle, Receipt, Star, Wallet, XCircle } from "lucide-react";
import { TrendChart } from "@/components/charts";
import { DashboardShell } from "@/components/dashboard-shell";
import { ErrorState, Panel, StatsSkeleton, Thumb, asArray, idOf, num, text } from "@/components/dashboard-widgets";
import { ArrowLink, EmptyState, StatCard, Stars } from "@/components/ui";
import { money } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function SellerDashboardPage() {
  const { data, error, loading, reload } = useApi<AnyRecord>("/seller/dashboard", { requireRole: "seller" });
  const monthly = asArray<AnyRecord>(data?.monthlySales).map((row) => ({
    label: text(row.month, ""),
    sales: num(row.sales),
    gross: num(row.gross),
    earnings: num(row.earnings),
  }));
  const bestSelling = asArray<AnyRecord>(data?.bestSellingProducts);

  return (
    <DashboardShell role="seller" title="Seller overview" subtitle="Catalog health, sales and earnings from real orders.">
      {loading && <StatsSkeleton count={8} />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && data && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <ArrowLink href="/dashboard/seller/products/add">
              <PlusCircle className="h-4 w-4" /> Add product
            </ArrowLink>
            <ArrowLink href="/dashboard/seller/products" className="!bg-none !bg-white !text-ink ring-1 ring-ink/10">
              Manage products
            </ArrowLink>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total products" value={num(data.totalProducts)} icon={<Package className="h-5 w-5" />} />
            <StatCard label="Approved" value={num(data.approvedProducts)} note="Live in the store" icon={<BadgeCheck className="h-5 w-5" />} />
            <StatCard label="Pending approval" value={num(data.pendingProducts)} note="Waiting for admin review" icon={<Clock3 className="h-5 w-5" />} />
            <StatCard label="Rejected" value={num(data.rejectedProducts)} note="Check the reason and resubmit" icon={<XCircle className="h-5 w-5" />} />
            <StatCard label="Average rating" value={num(data.averageRating) ? num(data.averageRating).toFixed(1) : "New"} icon={<Star className="h-5 w-5" />} />
            <StatCard label="Total sales" value={num(data.totalSales)} note="Units sold" icon={<Receipt className="h-5 w-5" />} />
            <StatCard label="Gross sales" value={money(num(data.grossSales))} note={`Commission ${money(num(data.platformCommission))}`} icon={<Boxes className="h-5 w-5" />} />
            <StatCard label="Estimated earnings" value={money(num(data.estimatedEarnings))} note="After platform commission" icon={<Wallet className="h-5 w-5" />} />
          </div>

          <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
            <Panel title="Monthly earnings" subtitle="Net earnings per month from paid orders">
              <TrendChart data={monthly} dataKey="earnings" label="Earnings" />
              {monthly.length > 0 && (
                <div className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
                  <p className="rounded-2xl bg-cream px-4 py-3"><span className="font-extrabold text-ink">{monthly.reduce((sum, row) => sum + row.sales, 0)}</span> units in chart period</p>
                  <p className="rounded-2xl bg-cream px-4 py-3">Gross <span className="font-extrabold text-ink">{money(monthly.reduce((sum, row) => sum + row.gross, 0))}</span></p>
                  <p className="rounded-2xl bg-cream px-4 py-3">Net <span className="font-extrabold text-ink">{money(monthly.reduce((sum, row) => sum + row.earnings, 0))}</span></p>
                </div>
              )}
            </Panel>

            <Panel title="Best-selling products" subtitle="Ranked by units sold">
              {bestSelling.length === 0 ? (
                <EmptyState title="No sales yet" message="Once buyers purchase your products, your top sellers will rank here." />
              ) : (
                <ol className="divide-y divide-ink/[0.05]">
                  {bestSelling.map((product, index) => {
                    const productId = text(product.productId ?? product.id ?? product._id, "");
                    return (
                      <li key={`${productId}-${index}`} className="flex items-center gap-3 py-3.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet/10 text-sm font-extrabold text-violet">{index + 1}</span>
                        <Thumb src={product.thumbnailUrl as string | undefined} alt={text(product.name ?? product.title, "Product")} className="h-11 w-14" />
                        <div className="min-w-0 flex-1">
                          {productId ? (
                            <Link href={`/products/${productId}`} className="line-clamp-1 font-bold text-ink hover:text-violet">
                              {text(product.name ?? product.title, "Digital product")}
                            </Link>
                          ) : (
                            <p className="line-clamp-1 font-bold text-ink">{text(product.name ?? product.title, "Digital product")}</p>
                          )}
                          <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                            {num(product.totalSales ?? product.sales)} sales
                            {product.averageRating ? <Stars rating={num(product.averageRating)} /> : null}
                          </p>
                        </div>
                        <p className="font-extrabold text-ink">{money(num(product.grossSales ?? product.revenue ?? product.earnings))}</p>
                      </li>
                    );
                  })}
                </ol>
              )}
              <p className="mt-4 text-xs text-slate-500">Product ids are shown on the My Products page ({idOf(bestSelling[0]) ? "linked above" : "no data yet"}).</p>
            </Panel>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
