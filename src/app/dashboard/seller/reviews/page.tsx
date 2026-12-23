"use client";

import Link from "next/link";
import { useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { Avatar, ErrorState, Pagination, TableSkeleton, asArray, idOf, num, text } from "@/components/dashboard-widgets";
import { Badge, EmptyState, Select, Stars } from "@/components/ui";
import { queryString } from "@/lib/api";
import { dateText } from "@/lib/format";
import type { Product, Review } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function SellerReviewsPage() {
  const [page, setPage] = useState(1);
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState("");
  const productsQuery = useApi<Product[]>("/seller/products?limit=100", { requireRole: "seller" });
  const { data, meta, error, loading, reload } = useApi<Review[]>(
    `/seller/reviews${queryString({ productId, rating, page, limit: 10 })}`, { requireRole: "seller" }
  );
  const reviews = asArray<Review>(data);
  const average = reviews.length ? reviews.reduce((sum, review) => sum + num(review.rating), 0) / reviews.length : 0;

  return (
    <DashboardShell role="seller" title="Product reviews" subtitle="What buyers are saying about your products.">
      <div className="mb-6 grid gap-3 rounded-3xl border border-ink/[0.06] bg-white p-4 shadow-[0_12px_35px_rgba(22,20,43,0.05)] sm:grid-cols-2">
        <Select
          value={productId}
          aria-label="Filter by product"
          onChange={(event) => { setProductId(event.target.value); setPage(1); }}
        >
          <option value="">All my products</option>
          {asArray<Product>(productsQuery.data).map((product) => (
            <option key={idOf(product)} value={idOf(product)}>{product.name}</option>
          ))}
        </Select>
        <Select
          value={rating}
          aria-label="Filter by rating"
          onChange={(event) => { setRating(event.target.value); setPage(1); }}
        >
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((star) => (
            <option key={star} value={star}>{star} star{star === 1 ? "" : "s"}</option>
          ))}
        </Select>
      </div>

      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && reviews.length === 0 && (
        <EmptyState title="No reviews match" message="Buyer reviews for the selected product and rating will appear here." />
      )}
      {!loading && !error && reviews.length > 0 && (
        <>
          <p className="mb-5 flex items-center gap-2 text-sm font-bold text-slate-500">
            Average on this page <Stars rating={average} /> · {meta?.total ?? reviews.length} review{(meta?.total ?? reviews.length) === 1 ? "" : "s"}
          </p>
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
                        {review.productName || text(review.productId)}
                      </Link>{" "}
                      · {dateText(review.createdAt)}
                    </p>
                  </div>
                  <Stars rating={num(review.rating)} />
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{review.comment}</p>
                {review.isRemoved && (
                  <p className="mt-3"><Badge tone="red">Removed by admin</Badge></p>
                )}
              </article>
            ))}
          </div>
          <Pagination meta={meta} page={page} onPage={setPage} />
        </>
      )}
    </DashboardShell>
  );
}
