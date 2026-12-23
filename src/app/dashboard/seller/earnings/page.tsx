"use client";

import { Percent, Receipt, Wallet } from "lucide-react";
import { BarsChart, TrendChart } from "@/components/charts";
import { DashboardShell } from "@/components/dashboard-shell";
import { ErrorState, Panel, StatsSkeleton, asArray, num, text } from "@/components/dashboard-widgets";
import { EmptyState, StatCard, TableWrap, tdClass, thClass } from "@/components/ui";
import { money } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function SellerEarningsPage() {
  const { data, error, loading, reload } = useApi<AnyRecord>("/seller/earnings", { requireRole: "seller" });
  const history = asArray<AnyRecord>(data?.history).map((row) => ({
    label: text(row.month, ""),
    gross: num(row.gross),
    commission: num(row.commission),
    net: num(row.net),
  }));
  const commissionRate = num(data?.commissionRate);
  const rateLabel = commissionRate > 0 && commissionRate <= 1 ? `${(commissionRate * 100).toFixed(0)}%` : `${commissionRate.toFixed(0)}%`;

  return (
    <DashboardShell role="seller" title="Earnings" subtitle="Gross sales, platform commission and your net payout estimate.">
      {loading && <StatsSkeleton count={3} />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Gross sales" value={money(num(data.grossSales))} icon={<Receipt className="h-5 w-5" />} />
            <StatCard label="Platform commission" value={money(num(data.platformCommission))} note={`Rate ${rateLabel}`} icon={<Percent className="h-5 w-5" />} />
            <StatCard label="Net earnings" value={money(num(data.netEarnings))} note="Estimated payout" icon={<Wallet className="h-5 w-5" />} />
            <StatCard
              label="You keep"
              value={num(data.grossSales) > 0 ? `${((num(data.netEarnings) / num(data.grossSales)) * 100).toFixed(0)}%` : "—"}
              note="Of every gross sale"
              icon={<Percent className="h-5 w-5" />}
            />
          </div>

          <div className="grid items-start gap-6 xl:grid-cols-2">
            <Panel title="Net earnings by month">
              <TrendChart data={history} dataKey="net" label="Net earnings" />
            </Panel>
            <Panel title="Gross sales by month">
              <BarsChart data={history} dataKey="gross" label="Gross sales" />
            </Panel>
          </div>

          <Panel title="Monthly history" subtitle="Commission is deducted per sale at the platform rate.">
            {history.length === 0 ? (
              <EmptyState title="No earnings history yet" message="Monthly gross, commission and net figures will build up as you sell." />
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <th className={thClass}>Month</th>
                    <th className={thClass}>Gross</th>
                    <th className={thClass}>Commission</th>
                    <th className={thClass}>Net</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((row) => (
                    <tr key={row.label} className="hover:bg-cream/60">
                      <td className={`${tdClass} font-bold text-ink`}>{row.label}</td>
                      <td className={tdClass}>{money(row.gross)}</td>
                      <td className={tdClass}>−{money(row.commission)}</td>
                      <td className={`${tdClass} font-extrabold text-emerald-700`}>{money(row.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Panel>
        </div>
      )}
    </DashboardShell>
  );
}
