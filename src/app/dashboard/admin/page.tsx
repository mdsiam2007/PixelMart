"use client";

import { Boxes, Clock3, Receipt, ShoppingBag, Store, UserRound, Users, Wallet } from "lucide-react";
import { BarsChart, DonutChart, TrendChart } from "@/components/charts";
import { DashboardShell } from "@/components/dashboard-shell";
import { ErrorState, Panel, StatsSkeleton, asArray, num, text } from "@/components/dashboard-widgets";
import { ArrowLink, StatCard } from "@/components/ui";
import { money } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function AdminDashboardPage() {
  const { data, error, loading, reload } = useApi<AnyRecord>("/admin/dashboard", { requireRole: "admin" });
  const monthlySales = asArray<AnyRecord>(data?.monthlySales).map((row) => ({
    label: text(row.month, ""),
    orders: num(row.orders),
    revenue: num(row.revenue),
  }));
  const registrations = asArray<AnyRecord>(data?.userRegistrations).map((row) => ({
    label: text(row.month, ""),
    registrations: num(row.registrations),
  }));
  const categories = asArray<AnyRecord>(data?.categoryDistribution).map((row) => ({
    label: text(row.category, "Uncategorized"),
    value: num(row.products),
    sales: num(row.sales),
  }));

  return (
    <DashboardShell role="admin" title="Admin overview" subtitle="Marketplace health from live database aggregations.">
      {loading && <StatsSkeleton count={8} />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total users" value={num(data.totalUsers)} icon={<Users className="h-5 w-5" />} />
            <StatCard label="Sellers" value={num(data.totalSellers)} icon={<Store className="h-5 w-5" />} />
            <StatCard label="Buyers" value={num(data.totalBuyers)} icon={<UserRound className="h-5 w-5" />} />
            <StatCard label="Total products" value={num(data.totalProducts)} icon={<Boxes className="h-5 w-5" />} />
            <StatCard
              label="Pending approvals"
              value={num(data.pendingApprovals)}
              note="Products waiting for review"
              icon={<Clock3 className="h-5 w-5" />}
            />
            <StatCard label="Total orders" value={num(data.totalOrders)} icon={<ShoppingBag className="h-5 w-5" />} />
            <StatCard label="Paid orders" value={num(data.paidOrders)} icon={<Receipt className="h-5 w-5" />} />
            <StatCard label="Gross revenue" value={money(num(data.grossRevenue))} note="From paid orders" icon={<Wallet className="h-5 w-5" />} />
          </div>

          {num(data.pendingApprovals) > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-200 bg-amber-50 px-5 py-4">
              <p className="text-sm font-bold text-amber-900">
                {num(data.pendingApprovals)} product{num(data.pendingApprovals) === 1 ? "" : "s"} waiting for approval.
              </p>
              <ArrowLink href="/dashboard/admin/products" className="!px-4 !py-2 text-xs">Review products</ArrowLink>
            </div>
          )}

          <div className="grid items-start gap-6 xl:grid-cols-2">
            <Panel title="Monthly revenue" subtitle="Paid order revenue per month">
              <TrendChart data={monthlySales} dataKey="revenue" label="Revenue" />
            </Panel>
            <Panel title="Monthly orders" subtitle="Orders placed per month">
              <BarsChart data={monthlySales} dataKey="orders" label="Orders" />
            </Panel>
            <Panel title="User registrations" subtitle="New accounts per month">
              <BarsChart data={registrations} dataKey="registrations" label="Registrations" />
            </Panel>
            <Panel title="Category distribution" subtitle="Products per category">
              <DonutChart data={categories.map(({ label, value }) => ({ label, value }))} />
              {categories.length > 0 && (
                <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
                  {categories.map((category) => (
                    <li key={category.label} className="flex justify-between gap-3">
                      <span className="font-semibold">{category.label}</span>
                      <span>{category.value} products · {category.sales} sales</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
