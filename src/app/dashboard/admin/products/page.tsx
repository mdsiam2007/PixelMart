"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Eye, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  ErrorState, Modal, Pagination, ReasonForm, SearchBox, StatusBadge, TableSkeleton, Thumb, asArray, idOf, num,
  useDebouncedSearch,
} from "@/components/dashboard-widgets";
import { Badge, EmptyState, Select, Stars, TableWrap, tdClass, thClass } from "@/components/ui";
import { apiData, errorMessage, queryString } from "@/lib/api";
import { dateText, effectivePrice, money } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function AdminProductsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("pending");
  const { input, setInput, search } = useDebouncedSearch();

  const { data, meta, error, loading, reload } = useApi<Product[]>(
    `/admin/products${queryString({ status, search, page, limit: 10 })}`, { requireRole: "admin" }
  );
  const products = asArray<Product>(data);
  const [acting, setActing] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Product | null>(null);
  const [preview, setPreview] = useState<Product | null>(null);

  async function setProductStatus(product: Product, nextStatus: string, rejectionReason?: string) {
    setActing(idOf(product));
    try {
      await apiData(`/admin/products/${idOf(product)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus, ...(rejectionReason ? { rejectionReason } : {}) }),
      });
      toast.success(`Product ${nextStatus}`);
      setRejecting(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setActing(null);
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete “${product.name}” from the marketplace? This cannot be undone.`)) return;
    setActing(idOf(product));
    try {
      await apiData(`/admin/products/${idOf(product)}`, { method: "DELETE" });
      toast.success("Product deleted");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setActing(null);
    }
  }

  return (
    <DashboardShell role="admin" title="Products" subtitle="Moderate the catalog: approve, reject with a reason, or remove.">
      <div className="mb-6 flex flex-wrap gap-3">
        <SearchBox value={input} onChange={(value) => { setInput(value); setPage(1); }} placeholder="Search products…" className="min-w-56 flex-1" />
        <Select value={status} aria-label="Filter by status" className="!w-auto" onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="archived">Archived</option>
        </Select>
      </div>

      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && products.length === 0 && (
        <EmptyState title="No products match" message="Try a different search or status filter." />
      )}
      {!loading && !error && products.length > 0 && (
        <>
          <TableWrap>
            <thead>
              <tr>
                <th className={thClass}>Product</th>
                <th className={thClass}>Seller</th>
                <th className={thClass}>Category</th>
                <th className={thClass}>Price</th>
                <th className={thClass}>Sales / rating</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Submitted</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={idOf(product)} className="hover:bg-cream/60">
                  <td className={tdClass}>
                    <div className="flex items-center gap-3">
                      <Thumb src={product.thumbnailUrl} alt={product.name} />
                      <div className="min-w-0">
                        <p className="max-w-64 truncate font-bold text-ink">{product.name}</p>
                        <p className="text-xs text-slate-500">{product.fileType} · {product.fileSize}</p>
                        {product.status === "rejected" && product.rejectionReason && (
                          <p className="mt-1 max-w-64 text-xs font-semibold text-red-600">Reason: {product.rejectionReason}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className={tdClass}>{product.sellerName || "—"}</td>
                  <td className={tdClass}>{product.categoryName || "—"}</td>
                  <td className={`${tdClass} font-extrabold text-ink`}>{money(effectivePrice(product))}</td>
                  <td className={tdClass}>
                    <span className="block">{num(product.totalSales)} sales</span>
                    <Stars rating={num(product.averageRating)} count={num(product.reviewCount)} />
                  </td>
                  <td className={tdClass}><StatusBadge status={product.status} /></td>
                  <td className={tdClass}>{dateText(product.createdAt)}</td>
                  <td className={tdClass}>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreview(product)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-2 text-xs font-extrabold text-slate-700 transition hover:text-violet"
                      >
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </button>
                      {product.status !== "approved" && (
                        <button
                          type="button"
                          disabled={acting === idOf(product)}
                          onClick={() => {
                            if (window.confirm(`Approve “${product.name}” for the store?`)) void setProductStatus(product, "approved");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-2 text-xs font-extrabold text-emerald-700 transition hover:bg-emerald-200 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {product.status !== "rejected" && (
                        <button
                          type="button"
                          disabled={acting === idOf(product)}
                          onClick={() => setRejecting(product)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3.5 py-2 text-xs font-extrabold text-red-700 transition hover:bg-red-200 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Delete ${product.name}`}
                        disabled={acting === idOf(product)}
                        onClick={() => deleteProduct(product)}
                        className="grid h-8 w-8 place-items-center rounded-full bg-red-100 text-red-700 transition hover:bg-red-200 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination meta={meta} page={page} onPage={setPage} />
        </>
      )}

      <Modal open={Boolean(rejecting)} title="Reject product" subtitle={rejecting?.name} onClose={() => setRejecting(null)}>
        {rejecting && (
          <ReasonForm
            label="Rejection reason (required, shown to the seller)"
            placeholder="e.g. Preview images do not match the deliverable file…"
            submitLabel="Reject product"
            busy={acting === idOf(rejecting)}
            onCancel={() => setRejecting(null)}
            onSubmit={(reason) => setProductStatus(rejecting, "rejected", reason)}
          />
        )}
      </Modal>

      <Modal open={Boolean(preview)} title="Product preview" subtitle={preview?.name} onClose={() => setPreview(null)} wide>
        {preview && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <Thumb src={preview.thumbnailUrl} alt={preview.name} className="h-36 w-56" />
              {asArray<string>(preview.previewImages).slice(0, 3).map((image) => (
                <Thumb key={image} src={image} alt={`${preview.name} preview`} className="h-36 w-56" />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={preview.status} />
              {preview.categoryName && <Badge>{preview.categoryName}</Badge>}
              <span className="font-extrabold text-ink">{money(effectivePrice(preview))}</span>
              <span className="text-sm text-slate-500">by {preview.sellerName || "seller"} · {preview.fileType} · {preview.fileSize}</span>
            </div>
            <p className="text-sm font-semibold leading-6 text-ink">{preview.shortDescription}</p>
            {preview.fullDescription && <p className="whitespace-pre-line text-sm leading-6 text-slate-600">{preview.fullDescription}</p>}
            {asArray<string>(preview.tags).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {asArray<string>(preview.tags).map((tag) => (
                  <Badge key={tag} tone="slate">{tag}</Badge>
                ))}
              </div>
            )}
            <Link href={`/products/${idOf(preview)}`} className="inline-block text-sm font-extrabold text-violet hover:underline">
              Open store page
            </Link>
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
}
