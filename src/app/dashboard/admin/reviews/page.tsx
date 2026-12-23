"use client";

import Link from "next/link";
import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  Avatar, ErrorState, Modal, Pagination, ReasonForm, SearchBox, TableSkeleton, asArray, idOf, num, useDebouncedSearch,
} from "@/components/dashboard-widgets";
import { Badge, EmptyState, Stars } from "@/components/ui";
import { apiData, errorMessage, queryString } from "@/lib/api";
import { dateText } from "@/lib/format";
import type { Review } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function AdminReviewsPage() {
  const [page, setPage] = useState(1);
  const { input, setInput, search } = useDebouncedSearch();

  const { data, meta, error, loading, reload } = useApi<Review[]>(
    `/admin/reviews${queryString({ search, page, limit: 10 })}`, { requireRole: "admin" }
  );
  const reviews = asArray<Review>(data);
  const [removing, setRemoving] = useState<Review | null>(null);
  const [busy, setBusy] = useState(false);

  async function removeReview(reason: string) {
    if (!removing) return;
    setBusy(true);
    try {
      await apiData(`/admin/reviews/${idOf(removing)}/remove`, {
        method: "PATCH",
        body: JSON.stringify({ moderationReason: reason }),
      });
      toast.success("Review removed from the store");
      setRemoving(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardShell role="admin" title="Reviews" subtitle="Moderate buyer reviews across the marketplace.">
      <div className="mb-6">
        <SearchBox value={input} onChange={(value) => { setInput(value); setPage(1); }} placeholder="Search reviews, products, buyers…" className="max-w-xl" />
      </div>

      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && reviews.length === 0 && (
        <EmptyState title="No reviews match" message="Buyer reviews will appear here for moderation." />
      )}
      {!loading && !error && reviews.length > 0 && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {reviews.map((review) => (
              <article key={idOf(review)} className="rounded-3xl border border-ink/[0.06] bg-white p-5 shadow-[0_12px_35px_rgba(22,20,43,0.05)]">
                <div className="flex items-start gap-3">
                  <Avatar src={(review as { buyerProfileImage?: string }).buyerProfileImage} name={review.buyerName || review.reviewerName} />
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold text-ink">{review.buyerName || review.reviewerName || "PixelMart buyer"}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      on{" "}
                      <Link href={`/products/${review.productId}`} className="font-bold text-violet hover:underline">
                        {review.productName || "product"}
                      </Link>{" "}
                      · {dateText(review.createdAt)}
                    </p>
                  </div>
                  <Stars rating={num(review.rating)} />
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{review.comment}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {review.isRemoved ? (
                    <>
                      <Badge tone="red">Removed</Badge>
                      {review.moderationReason && <span className="text-xs font-semibold text-slate-500">{review.moderationReason}</span>}
                    </>
                  ) : (
                    <>
                      <Badge tone="green">Published</Badge>
                      <button
                        type="button"
                        onClick={() => setRemoving(review)}
                        className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-red-100 px-4 py-2 text-xs font-extrabold text-red-700 transition hover:bg-red-200"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" /> Remove review
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
          <Pagination meta={meta} page={page} onPage={setPage} />
        </>
      )}

      <Modal open={Boolean(removing)} title="Remove review" subtitle={removing?.productName} onClose={() => setRemoving(null)}>
        {removing && (
          <>
            <p className="mb-2 rounded-2xl bg-cream px-4 py-3 text-sm leading-6 text-slate-600">“{removing.comment}”</p>
            <ReasonForm
              label="Moderation reason (shown to the buyer and seller)"
              placeholder="e.g. Contains abusive language / spam links…"
              submitLabel="Remove review"
              busy={busy}
              onCancel={() => setRemoving(null)}
              onSubmit={removeReview}
            />
          </>
        )}
      </Modal>
    </DashboardShell>
  );
}
