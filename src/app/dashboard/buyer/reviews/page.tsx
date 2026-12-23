"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { Pencil, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  ErrorState, Modal, Pagination, Panel, TableSkeleton, asArray, idOf, num, text, zodErrors,
} from "@/components/dashboard-widgets";
import { ArrowLink, Badge, EmptyState, Field, PrimaryButton, SecondaryButton, Select, Stars, Textarea } from "@/components/ui";
import { apiData, errorMessage, queryString } from "@/lib/api";
import { dateText } from "@/lib/format";
import type { AnyRecord, Order, Review } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const reviewSchema = z.object({
  productId: z.string().min(1, "Choose a purchased product"),
  rating: z.coerce.number().int().min(1, "Pick a rating from 1 to 5").max(5, "Pick a rating from 1 to 5"),
  comment: z.string().trim().min(3, "Write at least 3 characters").max(1000, "Keep it under 1000 characters"),
});

function RatingPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? "" : "s"}`}
          onClick={() => onChange(star)}
          className="rounded-full p-1 transition hover:scale-110"
        >
          <Star className={`h-7 w-7 ${star <= value ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
        </button>
      ))}
      <span className="ml-2 text-sm font-bold text-slate-500">{value}/5</span>
    </div>
  );
}

export default function BuyerReviewsPage() {
  const [page, setPage] = useState(1);
  const reviewsQuery = useApi<Review[]>(`/reviews/mine${queryString({ page, limit: 10 })}`, { requireRole: "buyer" });
  const purchasesQuery = useApi<Order[]>("/buyer/purchases?limit=50", { requireRole: "buyer" });
  const reviews = asArray<Review>(reviewsQuery.data);

  const purchasedOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const order of asArray<Order>(purchasesQuery.data)) {
      if (order.paymentStatus !== "paid") continue;
      for (const item of asArray<AnyRecord>(order.items)) {
        const productId = text(item.productId, "");
        if (productId && !seen.has(productId)) seen.set(productId, text(item.title, "Digital product"));
      }
    }
    return [...seen.entries()].map(([id, title]) => ({ id, title }));
  }, [purchasesQuery.data]);

  const [form, setForm] = useState({ productId: "", rating: 5, comment: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Review | null>(null);
  const [editForm, setEditForm] = useState({ rating: 5, comment: "" });
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<string | null>(null);

  async function createReview(event: FormEvent) {
    event.preventDefault();
    const parsed = reviewSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await apiData("/reviews", { method: "POST", body: JSON.stringify(parsed.data) });
      toast.success("Review published");
      setForm({ productId: "", rating: 5, comment: "" });
      setPage(1);
      await reviewsQuery.reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function startEdit(review: Review) {
    setEditing(review);
    setEditForm({ rating: num(review.rating) || 5, comment: review.comment || "" });
    setEditErrors({});
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const parsed = reviewSchema.omit({ productId: true }).safeParse(editForm);
    if (!parsed.success) {
      setEditErrors(zodErrors(parsed.error));
      return;
    }
    setBusy(true);
    try {
      await apiData(`/reviews/${idOf(editing)}`, { method: "PATCH", body: JSON.stringify(parsed.data) });
      toast.success("Review updated");
      setEditing(null);
      await reviewsQuery.reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function deleteReview(review: Review) {
    if (!window.confirm("Delete this review permanently?")) return;
    setDeleting(idOf(review));
    try {
      await apiData(`/reviews/${idOf(review)}`, { method: "DELETE" });
      toast.success("Review deleted");
      await reviewsQuery.reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setDeleting(null);
    }
  }

  return (
    <DashboardShell role="buyer" title="My reviews" subtitle="Share honest feedback on products you purchased.">
      <div className="grid items-start gap-6 xl:grid-cols-[380px_1fr]">
        <Panel title="Write a review" subtitle="Only paid purchases can be reviewed.">
          {purchasesQuery.loading ? (
            <p className="text-sm font-semibold text-slate-500">Loading your purchases…</p>
          ) : purchasesQuery.error ? (
            <ErrorState message={purchasesQuery.error} onRetry={purchasesQuery.reload} />
          ) : purchasedOptions.length === 0 ? (
            <EmptyState
              title="Nothing to review yet"
              message="Buy a product first, then come back to review it."
              action={<ArrowLink href="/explore">Browse products</ArrowLink>}
            />
          ) : (
            <form onSubmit={createReview} className="space-y-4" noValidate>
              <Field label="Purchased product" error={errors.productId}>
                <Select value={form.productId} onChange={(event) => setForm({ ...form, productId: event.target.value })}>
                  <option value="">Choose a product…</option>
                  {purchasedOptions.map((option) => (
                    <option key={option.id} value={option.id}>{option.title}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Your rating" error={errors.rating}>
                <RatingPicker value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
              </Field>
              <Field label="Comment" error={errors.comment}>
                <Textarea
                  value={form.comment}
                  onChange={(event) => setForm({ ...form, comment: event.target.value })}
                  placeholder="What did you love? How was the quality and delivery?"
                  maxLength={1000}
                />
              </Field>
              <PrimaryButton type="submit" disabled={busy} className="w-full">
                {busy ? "Publishing…" : "Publish review"}
              </PrimaryButton>
            </form>
          )}
        </Panel>

        <div>
          {reviewsQuery.loading && <TableSkeleton />}
          {!reviewsQuery.loading && reviewsQuery.error && <ErrorState message={reviewsQuery.error} onRetry={reviewsQuery.reload} />}
          {!reviewsQuery.loading && !reviewsQuery.error && reviews.length === 0 && (
            <EmptyState title="No reviews yet" message="Your published reviews will appear here so you can edit or remove them." />
          )}
          {!reviewsQuery.loading && !reviewsQuery.error && reviews.length > 0 && (
            <>
              <div className="space-y-4">
                {reviews.map((review) => (
                  <article key={idOf(review)} className="rounded-3xl border border-ink/[0.06] bg-white p-5 shadow-[0_12px_35px_rgba(22,20,43,0.05)]">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <Link href={`/products/${review.productId}`} className="font-extrabold text-ink hover:text-violet">
                          {review.productName || "Purchased product"}
                        </Link>
                        <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          <Stars rating={num(review.rating)} /> · {dateText(review.createdAt)}
                        </p>
                      </div>
                      {review.isRemoved ? <Badge tone="red">Removed by admin</Badge> : <Badge tone="green">Published</Badge>}
                    </div>
                    <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{review.comment}</p>
                    {review.isRemoved && review.moderationReason && (
                      <p className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">Moderation note: {review.moderationReason}</p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <SecondaryButton type="button" onClick={() => startEdit(review)}>
                        <Pencil className="h-4 w-4" /> Edit
                      </SecondaryButton>
                      <button
                        type="button"
                        disabled={deleting === idOf(review)}
                        onClick={() => deleteReview(review)}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-extrabold text-red-600 ring-1 ring-red-100 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" /> {deleting === idOf(review) ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <Pagination meta={reviewsQuery.meta} page={page} onPage={setPage} />
            </>
          )}
        </div>
      </div>

      <Modal open={Boolean(editing)} title="Edit review" subtitle={editing?.productName} onClose={() => setEditing(null)}>
        <form onSubmit={saveEdit} className="space-y-4" noValidate>
          <Field label="Your rating" error={editErrors.rating}>
            <RatingPicker value={editForm.rating} onChange={(rating) => setEditForm({ ...editForm, rating })} />
          </Field>
          <Field label="Comment" error={editErrors.comment}>
            <Textarea value={editForm.comment} onChange={(event) => setEditForm({ ...editForm, comment: event.target.value })} maxLength={1000} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <PrimaryButton type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</PrimaryButton>
            <SecondaryButton type="button" onClick={() => setEditing(null)}>Cancel</SecondaryButton>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}
