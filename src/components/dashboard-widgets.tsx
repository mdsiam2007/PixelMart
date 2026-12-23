"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Copy, Download, ExternalLink, RefreshCw, Search, X } from "lucide-react";
import { toast } from "sonner";
import type { ZodError } from "zod";
import { apiData, errorMessage } from "@/lib/api";
import { dateText, money, shortId } from "@/lib/format";
import type { AnyRecord, Order, PageMeta } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { Badge, EmptyState, Input, LoadingState, PrimaryButton, SecondaryButton, Skeleton, statusTone } from "./ui";

/* ---------- small value helpers (dashboard payloads are flexible) ---------- */

export const idOf = (record: AnyRecord | null | undefined): string =>
  record ? String(record.id ?? record._id ?? "") : "";

export const num = (value: unknown): number => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const text = (value: unknown, fallback = "—"): string =>
  value === null || value === undefined || value === "" ? fallback : String(value);

export const asArray = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

export const parseList = (value: string): string[] =>
  value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);

export function zodErrors(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function useDebouncedSearch(initial = "") {
  const [input, setInput] = useState(initial);
  const [search, setSearch] = useState(initial);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 400);
    return () => clearTimeout(timer);
  }, [input]);
  return { input, setInput, search };
}

/* ---------- layout / state pieces ---------- */

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-3xl border border-ink/[0.06] bg-white p-5 shadow-[0_12px_35px_rgba(22,20,43,0.05)] sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-lg font-extrabold tracking-tight text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-3xl border border-red-200 bg-red-50 px-6 py-12 text-center">
      <AlertTriangle className="mx-auto h-10 w-10 text-red-500" />
      <h3 className="mt-4 text-lg font-extrabold text-ink">Could not load this data</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{message}</p>
      <div className="mt-5 flex justify-center">
        <SecondaryButton type="button" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" /> Try again
        </SecondaryButton>
      </div>
    </div>
  );
}

export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <Skeleton key={index} className="h-32" />
      ))}
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="space-y-3 rounded-3xl border border-ink/[0.06] bg-white p-5">
      {Array.from({ length: 5 }).map((_, index) => (
        <Skeleton key={index} className="h-12" />
      ))}
    </div>
  );
}

export function Pagination({ meta, page, onPage }: { meta?: PageMeta; page: number; onPage: (page: number) => void }) {
  if (!meta || meta.totalPages <= 1) {
    return meta ? <p className="mt-4 text-xs font-semibold text-slate-500">{meta.total} result{meta.total === 1 ? "" : "s"}</p> : null;
  }
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs font-semibold text-slate-500">
        Page {meta.page} of {meta.totalPages} · {meta.total} results
      </p>
      <div className="flex items-center gap-2">
        <SecondaryButton type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" /> Prev
        </SecondaryButton>
        {Array.from({ length: meta.totalPages })
          .map((_, index) => index + 1)
          .filter((p) => p === 1 || p === meta.totalPages || Math.abs(p - page) <= 1)
          .map((p, index, list) => (
            <span key={p} className="flex items-center gap-2">
              {index > 0 && list[index - 1] !== p - 1 && <span className="text-slate-400">…</span>}
              <button
                type="button"
                onClick={() => onPage(p)}
                aria-current={p === page ? "page" : undefined}
                className={`h-9 min-w-9 rounded-full px-2 text-sm font-extrabold transition ${
                  p === page ? "bg-ink text-white" : "bg-white text-slate-600 ring-1 ring-ink/10 hover:text-ink"
                }`}
              >
                {p}
              </button>
            </span>
          ))}
        <SecondaryButton type="button" disabled={page >= meta.totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
          Next <ChevronRight className="h-4 w-4" />
        </SecondaryButton>
      </div>
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder = "Search…",
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="pl-10" aria-label={placeholder} />
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  /** Optional actions pinned below the scrollable body (always reachable). */
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    // Lock background scroll while the sheet is open (restore on close).
    const { body } = document;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      document.removeEventListener("keydown", onKey);
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/50 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`flex max-h-[100dvh] w-full flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)] sm:rounded-[1.75rem] ${
          wide ? "sm:max-w-3xl" : "sm:max-w-xl"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header stays pinned — never scrolls away or gets cut off on phones. */}
        <div className="shrink-0 border-b border-ink/[0.06] bg-white px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-7 sm:pt-6">
          <span aria-hidden className="mx-auto mb-3 block h-1.5 w-12 rounded-full bg-ink/15 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-xl font-extrabold tracking-tight text-ink">{title}</h2>
              {subtitle && <p className="mt-1 break-words text-sm text-slate-500">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="shrink-0 rounded-full bg-cream p-2 text-slate-600 transition hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        {/* Only the body scrolls; overscroll stays inside the sheet. */}
        <div className="modal-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-ink/[0.06] bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">{footer}</div>
        )}
      </div>
    </div>
  );
}

/** Inline reason form used for rejections / moderation instead of prompt(). */
export function ReasonForm({
  label,
  placeholder,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
  required = true,
}: {
  label: string;
  placeholder: string;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (reason: string) => void;
  onCancel: () => void;
  required?: boolean;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (required && reason.trim().length < 3) {
      setError("Please write a short reason (at least 3 characters).");
      return;
    }
    onSubmit(reason.trim());
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-3 rounded-2xl bg-cream p-4">
      <label className="block space-y-1.5">
        <span className="text-sm font-bold text-ink">{label}</span>
        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={placeholder}
          rows={3}
          className="w-full rounded-xl border border-ink/10 bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:border-violet focus:ring-4 focus:ring-violet/10"
        />
        {error && <span className="block text-xs font-semibold text-red-600">{error}</span>}
      </label>
      <div className="flex flex-wrap gap-2">
        <PrimaryButton type="submit" disabled={busy}>
          {busy ? "Working…" : submitLabel}
        </PrimaryButton>
        <SecondaryButton type="button" onClick={onCancel} disabled={busy}>
          Cancel
        </SecondaryButton>
      </div>
    </form>
  );
}

export function StatusBadge({ status }: { status?: string }) {
  return <Badge tone={statusTone(status)}>{text(status, "unknown")}</Badge>;
}

export function Thumb({ src, alt, className = "h-12 w-16" }: { src?: string | null; alt: string; className?: string }) {
  if (!src) return <span className={`grid shrink-0 place-items-center rounded-xl bg-violet/10 text-xs font-extrabold text-violet ${className}`}>PM</span>;
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-xl bg-violet/10 ${className}`}>
      <Image src={src} alt={alt} fill sizes="160px" className="object-cover" />
    </span>
  );
}

export function Avatar({ src, name, className = "h-10 w-10" }: { src?: string | null; name?: string; className?: string }) {
  if (!src) {
    return (
      <span className={`grid shrink-0 place-items-center rounded-full bg-violet font-extrabold text-white ${className}`}>
        {(name || "P").slice(0, 1).toUpperCase()}
      </span>
    );
  }
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full bg-violet/10 ${className}`}>
      <Image src={src} alt={name || "User"} fill sizes="80px" className="object-cover" />
    </span>
  );
}

/* ---------- download flow ---------- */

interface DownloadInfo {
  downloadUrl?: string | null;
  storageKey?: string;
  title?: string;
  fileType?: string;
  fileSize?: string;
}

export function DownloadButton({ productId, label = "Download", className }: { productId: string; label?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<DownloadInfo | null>(null);

  async function download() {
    if (!productId) return;
    setBusy(true);
    try {
      const result = await apiData<DownloadInfo>(`/products/${productId}/download`);
      if (result.downloadUrl) {
        window.open(result.downloadUrl, "_blank", "noopener,noreferrer");
        toast.success("Your download has started");
      } else {
        setInfo(result);
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PrimaryButton type="button" onClick={download} disabled={busy} className={className}>
        <Download className="h-4 w-4" /> {busy ? "Preparing…" : label}
      </PrimaryButton>
      <Modal open={Boolean(info)} title="Download ready" subtitle={info?.title} onClose={() => setInfo(null)}>
        {info && (
          <div className="space-y-4 text-sm">
            <p className="leading-6 text-slate-600">
              This product is delivered from PixelMart storage. Keep the storage key below — support can use it to re-issue your file if the direct link is unavailable.
            </p>
            <dl className="grid gap-3 rounded-2xl bg-cream p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-extrabold uppercase tracking-wider text-slate-500">File type</dt>
                <dd className="mt-1 font-bold text-ink">{text(info.fileType)}</dd>
              </div>
              <div>
                <dt className="text-xs font-extrabold uppercase tracking-wider text-slate-500">File size</dt>
                <dd className="mt-1 font-bold text-ink">{text(info.fileSize)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Storage key</dt>
                <dd className="mt-1 break-all font-mono text-xs font-semibold text-ink">{text(info.storageKey)}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              {info.storageKey && (
                <SecondaryButton
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(info.storageKey || "");
                      toast.success("Storage key copied");
                    } catch {
                      toast.error("Copy failed — select the key manually");
                    }
                  }}
                >
                  <Copy className="h-4 w-4" /> Copy storage key
                </SecondaryButton>
              )}
              <PrimaryButton type="button" onClick={() => setInfo(null)}>
                Done
              </PrimaryButton>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

/* ---------- order rendering ---------- */

export function OrderItems({ order, downloadable = false }: { order: Order; downloadable?: boolean }) {
  const items = asArray<AnyRecord>(order.items);
  if (!items.length) return <p className="text-sm text-slate-500">No items recorded for this order.</p>;
  return (
    <ul className="divide-y divide-ink/[0.05]">
      {items.map((item, index) => {
        const notices = asArray<AnyRecord>(item.updateNotices);
        return (
          <li key={`${text(item.productId, String(index))}-${index}`} className="flex flex-wrap items-center gap-3 py-3.5">
            <Thumb src={item.thumbnailUrl as string | undefined} alt={text(item.title, "Product")} />
            <div className="min-w-0 flex-1">
              <Link href={`/products/${text(item.productId, "")}`} className="font-bold text-ink hover:text-violet">
                {text(item.title, "Digital product")}
              </Link>
              <p className="mt-0.5 text-xs text-slate-500">
                Qty {num(item.quantity) || 1} · {money(num(item.unitPrice))} each
                {item.fileType ? ` · ${text(item.fileType)}` : ""}
              </p>
              {notices.length > 0 && (
                <div className="mt-2 space-y-1">
                  {notices.map((notice, noticeIndex) => (
                    <p key={noticeIndex} className="rounded-xl bg-violet/[0.07] px-3 py-2 text-xs leading-5 text-slate-600">
                      <span className="font-extrabold text-violet">Update {text(notice.version, "")}</span> — {text(notice.message)}
                      {notice.updatedAt ? <span className="text-slate-400"> · {dateText(notice.updatedAt as string)}</span> : null}
                    </p>
                  ))}
                </div>
              )}
            </div>
            <p className="font-extrabold text-ink">{money(num(item.grossAmount) || num(item.unitPrice) * (num(item.quantity) || 1))}</p>
            {downloadable && order.paymentStatus === "paid" && <DownloadButton productId={text(item.productId, "")} />}
          </li>
        );
      })}
    </ul>
  );
}

export function OrderSummaryRows({ order }: { order: Order }) {
  const rows: Array<[string, ReactNode]> = [
    ["Order", shortId(idOf(order as AnyRecord))],
    ["Placed", dateText(order.createdAt)],
    ["Payment", <StatusBadge key="payment" status={order.paymentStatus} />],
    ["Order status", <StatusBadge key="status" status={order.orderStatus} />],
    ["Gateway", text(order.gateway)],
    ["Subtotal", money(num(order.subtotal))],
    ["Discount", order.discountAmount ? `−${money(num(order.discountAmount))}${order.couponCode ? ` (${order.couponCode})` : ""}` : money(0)],
    ["Total paid", money(num(order.finalAmount), order.currency || "USD")],
  ];
  if (order.buyerName || order.buyerEmail) rows.splice(2, 0, ["Buyer", `${text(order.buyerName, "")} ${order.buyerEmail ? `· ${order.buyerEmail}` : ""}`.trim()]);
  return (
    <dl className="grid gap-x-6 gap-y-3 rounded-2xl bg-cream p-4 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-4">
          <dt className="font-semibold text-slate-500">{label}</dt>
          <dd className="text-right font-bold text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Fetches and shows one order in a modal. `endpoint` lets admin use /admin/orders/:id. */
export function OrderDetailModal({
  orderId,
  endpoint,
  downloadable = false,
  onClose,
}: {
  orderId: string | null;
  endpoint?: (id: string) => string;
  downloadable?: boolean;
  onClose: () => void;
}) {
  const path = orderId ? (endpoint ? endpoint(orderId) : `/orders/${orderId}`) : null;
  const { data, error, loading, reload } = useApi<Order>(path, { requireAuth: true });

  return (
    <Modal open={Boolean(orderId)} title="Order details" subtitle={orderId ? shortId(orderId) : undefined} onClose={onClose} wide>
      {loading && <LoadingState label="Loading order…" />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && data && (
        <div className="space-y-5">
          <OrderSummaryRows order={data} />
          <div>
            <h3 className="mb-1 text-sm font-extrabold uppercase tracking-wider text-slate-500">Items</h3>
            <OrderItems order={data} downloadable={downloadable} />
          </div>
        </div>
      )}
      {!loading && !error && !data && <EmptyState title="Order not found" message="This order could not be loaded." />}
    </Modal>
  );
}

export function ExternalProductLink({ productId, children }: { productId: string; children: ReactNode }) {
  return (
    <Link href={`/products/${productId}`} className="inline-flex items-center gap-1 font-bold text-violet hover:underline">
      {children} <ExternalLink className="h-3.5 w-3.5" />
    </Link>
  );
}
