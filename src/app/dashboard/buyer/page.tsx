"use client";

import Link from "next/link";
import { ArrowRight, Download, MessageSquareText, ShoppingBag, Store, Wallet } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  DownloadButton, ErrorState, Panel, StatsSkeleton, StatusBadge, Thumb, asArray, idOf, num, text,
} from "@/components/dashboard-widgets";
import { ArrowLink, EmptyState, StatCard } from "@/components/ui";
import { dateText, money, shortId } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function BuyerDashboardPage() {
  const { data, error, loading, reload } = useApi<AnyRecord>("/buyer/dashboard", { requireRole: "buyer" });
  const recentPurchases = asArray<AnyRecord>(data?.recentPurchases);
  const recentDownloads = asArray<AnyRecord>(data?.recentDownloads);

  return (
    <DashboardShell role="buyer" title="Buyer overview" subtitle="Your purchases, downloads and reviews at a glance.">
      {loading && <StatsSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total purchases" value={num(data.totalPurchases)} note="Paid orders in your library" icon={<ShoppingBag className="h-5 w-5" />} />
            <StatCard label="Total spent" value={money(num(data.totalSpent))} note="Across all completed orders" icon={<Wallet className="h-5 w-5" />} />
            <StatCard label="Downloadable products" value={num(data.downloadableProducts)} note="Ready whenever you are" icon={<Download className="h-5 w-5" />} />
            <StatCard label="Reviews written" value={num(data.totalReviews)} note="Helping other buyers decide" icon={<MessageSquareText className="h-5 w-5" />} />
          </div>

          <Link
            href="/become-seller"
            className="group flex flex-wrap items-center gap-4 rounded-[1.4rem] bg-ink p-5 text-white shadow-[0_14px_38px_rgba(22,20,43,0.18)] transition hover:-translate-y-0.5 sm:p-6"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-coral">
              <Store className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-extrabold sm:text-lg">Sell your digital products on PixelMart</span>
              <span className="mt-0.5 block text-sm leading-6 text-white/70">
                Apply to become a seller, list UI kits, templates and e-books, and keep 90% of every sale.
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-ink transition group-hover:gap-2.5">
              Become a Seller <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <div className="grid items-start gap-6 xl:grid-cols-[1.35fr_1fr]">
            <Panel
              title="Recent purchases"
              subtitle="Your latest orders"
              action={<ArrowLink href="/dashboard/buyer/purchases" className="!px-4 !py-2 text-xs">View all</ArrowLink>}
            >
              {recentPurchases.length === 0 ? (
                <EmptyState
                  title="No purchases yet"
                  message="When you buy a digital product it will appear here with its download."
                  action={<ArrowLink href="/explore">Browse products</ArrowLink>}
                />
              ) : (
                <ul className="divide-y divide-ink/[0.05]">
                  {recentPurchases.map((order) => {
                    const items = asArray<AnyRecord>(order.items);
                    const first = items[0];
                    return (
                      <li key={idOf(order)} className="flex flex-wrap items-center gap-3 py-3.5">
                        <Thumb src={first?.thumbnailUrl as string | undefined} alt={text(first?.title, "Product")} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-ink">
                            {text(first?.title, "Digital product")}
                            {items.length > 1 && <span className="font-semibold text-slate-500"> +{items.length - 1} more</span>}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {shortId(idOf(order))} · {dateText(order.createdAt as string)} · {money(num(order.finalAmount))}
                          </p>
                        </div>
                        <StatusBadge status={order.paymentStatus as string} />
                        <Link href="/dashboard/buyer/purchases" className="text-sm font-extrabold text-violet hover:underline">
                          Details
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="Recent downloads" subtitle="Files you grabbed lately">
              {recentDownloads.length === 0 ? (
                <EmptyState title="Nothing downloaded yet" message="Downloads from your purchases will be listed here." />
              ) : (
                <ul className="divide-y divide-ink/[0.05]">
                  {recentDownloads.map((download, index) => (
                    <li key={`${text(download.productId, String(index))}-${index}`} className="flex flex-wrap items-center gap-3 py-3.5">
                      <Thumb src={download.thumbnailUrl as string | undefined} alt={text(download.title, "Product")} className="h-11 w-14" />
                      <div className="min-w-0 flex-1">
                        <Link href={`/products/${text(download.productId, "")}`} className="line-clamp-1 font-bold text-ink hover:text-violet">
                          {text(download.title, "Digital product")}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">Downloaded {dateText(download.downloadedAt as string)}</p>
                      </div>
                      <DownloadButton productId={text(download.productId, "")} label="Again" />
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
