"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Archive, BellPlus, Eye, Pencil, PlusCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  ErrorState, Modal, Pagination, SearchBox, StatusBadge, TableSkeleton, Thumb, asArray, idOf, num, text,
  useDebouncedSearch, zodErrors,
} from "@/components/dashboard-widgets";
import { ArrowLink, EmptyState, Field, Input, PrimaryButton, SecondaryButton, Select, Stars, TableWrap, Textarea, tdClass, thClass } from "@/components/ui";
import { apiData, errorMessage, queryString } from "@/lib/api";
import { dateText, effectivePrice, money } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ProductForm, type ProductPayload } from "./product-form";

const noticeSchema = z.object({
  version: z.string().trim().min(1, "Enter a version, e.g. 1.1").max(30),
  message: z.string().trim().min(5, "Describe what changed (at least 5 characters)").max(500),
});

export default function SellerProductsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const { input, setInput, search } = useDebouncedSearch();

  const { data, meta, error, loading, reload } = useApi<Product[]>(
    `/seller/products${queryString({ status, search, page, limit: 10 })}`, { requireRole: "seller" }
  );
  const categoriesQuery = useApi<Category[]>("/categories");
  const products = asArray<Product>(data);

  const [editing, setEditing] = useState<Product | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [acting, setActing] = useState<string | null>(null);
  const [noticeFor, setNoticeFor] = useState<Product | null>(null);
  const [notice, setNotice] = useState({ version: "", message: "" });
  const [noticeErrors, setNoticeErrors] = useState<Record<string, string>>({});
  const [noticeBusy, setNoticeBusy] = useState(false);

  async function openEdit(product: Product) {
    setActing(idOf(product));
    try {
      const full = await apiData<Product>(`/seller/products/${idOf(product)}`);
      setEditing(full);
    } catch {
      setEditing(product);
    } finally {
      setActing(null);
    }
  }

  async function saveEdit(payload: ProductPayload) {
    if (!editing) return;
    setEditBusy(true);
    try {
      await apiData(`/seller/products/${idOf(editing)}`, { method: "PATCH", body: JSON.stringify(payload) });
      toast.success("Product updated");
      setEditing(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setEditBusy(false);
    }
  }

  async function archive(product: Product) {
    if (!window.confirm(`Archive “${product.name}”? It will leave the store but past buyers keep their downloads.`)) return;
    setActing(idOf(product));
    try {
      await apiData(`/seller/products/${idOf(product)}`, { method: "DELETE" });
      toast.success("Product archived");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setActing(null);
    }
  }

  async function permanentDelete(product: Product) {
    if (!window.confirm(`Permanently delete “${product.name}”? This cannot be undone.`)) return;
    setActing(idOf(product));
    try {
      await apiData(`/seller/products/${idOf(product)}?permanent=true`, { method: "DELETE" });
      toast.success("Product permanently deleted");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setActing(null);
    }
  }

  async function sendNotice(event: FormEvent) {
    event.preventDefault();
    if (!noticeFor) return;
    const parsed = noticeSchema.safeParse(notice);
    if (!parsed.success) {
      setNoticeErrors(zodErrors(parsed.error));
      return;
    }
    setNoticeErrors({});
    setNoticeBusy(true);
    try {
      await apiData(`/seller/products/${idOf(noticeFor)}/update-notice`, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      toast.success("Update notice sent to past buyers");
      setNoticeFor(null);
      setNotice({ version: "", message: "" });
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setNoticeBusy(false);
    }
  }

  return (
    <DashboardShell role="seller" title="My products" subtitle="Edit, archive and announce updates for your catalog.">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <SearchBox value={input} onChange={(value) => { setInput(value); setPage(1); }} placeholder="Search my products…" className="min-w-56 flex-1" />
        <Select
          value={status}
          aria-label="Filter by status"
          className="!w-auto"
          onChange={(event) => { setStatus(event.target.value); setPage(1); }}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="archived">Archived</option>
        </Select>
        <ArrowLink href="/dashboard/seller/products/add">
          <PlusCircle className="h-4 w-4" /> Add product
        </ArrowLink>
      </div>

      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && products.length === 0 && (
        <EmptyState
          title="No products found"
          message={search || status ? "Try a different search or status filter." : "Add your first digital product to start selling."}
          action={<ArrowLink href="/dashboard/seller/products/add">Add product</ArrowLink>}
        />
      )}
      {!loading && !error && products.length > 0 && (
        <>
          <TableWrap>
            <thead>
              <tr>
                <th className={thClass}>Product</th>
                <th className={thClass}>Category</th>
                <th className={thClass}>Price</th>
                <th className={thClass}>Sales</th>
                <th className={thClass}>Rating</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Updated</th>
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
                        {asArray(product.updateNotices).length > 0 && (
                          <p className="mt-1 text-xs text-slate-500">
                            Latest update {text(asArray<{ version?: string }>(product.updateNotices)[0]?.version, "")}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className={tdClass}>{product.categoryName || "—"}</td>
                  <td className={tdClass}>
                    <span className="font-extrabold text-ink">{money(effectivePrice(product))}</span>
                    {product.discountPrice && product.discountPrice < product.regularPrice && (
                      <span className="ml-1.5 text-xs text-slate-400 line-through">{money(product.regularPrice)}</span>
                    )}
                  </td>
                  <td className={tdClass}>{num(product.totalSales)}</td>
                  <td className={tdClass}><Stars rating={num(product.averageRating)} count={num(product.reviewCount)} /></td>
                  <td className={tdClass}><StatusBadge status={product.status} /></td>
                  <td className={tdClass}>{dateText(product.updatedAt || product.createdAt)}</td>
                  <td className={tdClass}>
                    <div className="flex flex-wrap gap-1.5">
                      <Link
                        href={`/products/${idOf(product)}`}
                        aria-label={`View ${product.name} in store`}
                        className="grid h-9 w-9 place-items-center rounded-full bg-cream text-slate-600 transition hover:text-violet"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        aria-label={`Edit ${product.name}`}
                        disabled={acting === idOf(product)}
                        onClick={() => openEdit(product)}
                        className="grid h-9 w-9 place-items-center rounded-full bg-violet/10 text-violet transition hover:bg-violet/20 disabled:opacity-50"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Send update notice for ${product.name}`}
                        onClick={() => { setNoticeFor(product); setNotice({ version: "", message: "" }); setNoticeErrors({}); }}
                        className="grid h-9 w-9 place-items-center rounded-full bg-coral/10 text-[#c2410c] transition hover:bg-coral/20"
                      >
                        <BellPlus className="h-4 w-4" />
                      </button>
                      {product.status !== "archived" && (
                        <button
                          type="button"
                          aria-label={`Archive ${product.name}`}
                          disabled={acting === idOf(product)}
                          onClick={() => archive(product)}
                          className="grid h-9 w-9 place-items-center rounded-full bg-amber-100 text-amber-800 transition hover:bg-amber-200 disabled:opacity-50"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Permanently delete ${product.name}`}
                        disabled={acting === idOf(product)}
                        onClick={() => permanentDelete(product)}
                        className="grid h-9 w-9 place-items-center rounded-full bg-red-100 text-red-700 transition hover:bg-red-200 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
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

      <Modal open={Boolean(editing)} title="Edit product" subtitle={editing?.name} onClose={() => setEditing(null)} wide>
        {editing && (
          <ProductForm
            key={idOf(editing)}
            categories={asArray<Category>(categoriesQuery.data)}
            initialProduct={editing}
            submitLabel="Save product"
            busy={editBusy}
            onSubmit={saveEdit}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <Modal open={Boolean(noticeFor)} title="Product update notice" subtitle={noticeFor?.name} onClose={() => setNoticeFor(null)}>
        <form onSubmit={sendNotice} className="space-y-4" noValidate>
          <p className="text-sm leading-6 text-slate-600">
            Past buyers will see this notice on their purchases page so they know a newer version is ready to download.
          </p>
          <Field label="Version" error={noticeErrors.version}>
            <Input value={notice.version} onChange={(event) => setNotice({ ...notice, version: event.target.value })} placeholder="1.1" />
          </Field>
          <Field label="What changed?" error={noticeErrors.message}>
            <Textarea
              value={notice.message}
              onChange={(event) => setNotice({ ...notice, message: event.target.value })}
              placeholder="Added 12 new presets and fixed the export bug…"
              maxLength={500}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <PrimaryButton type="submit" disabled={noticeBusy}>{noticeBusy ? "Sending…" : "Notify buyers"}</PrimaryButton>
            <SecondaryButton type="button" onClick={() => setNoticeFor(null)}>Cancel</SecondaryButton>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}
