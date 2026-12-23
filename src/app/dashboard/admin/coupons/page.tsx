"use client";

import { useState, type FormEvent } from "react";
import { Pencil, PlusCircle, TicketPercent, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  ErrorState, Modal, Panel, StatusBadge, TableSkeleton, asArray, idOf, num, text, zodErrors,
} from "@/components/dashboard-widgets";
import { Badge, EmptyState, Field, Input, PrimaryButton, SecondaryButton, Select, TableWrap, tdClass, thClass } from "@/components/ui";
import { apiData, errorMessage } from "@/lib/api";
import { dateText, money } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, "Code needs at least 3 characters")
      .max(40)
      .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, dashes or underscores only"),
    discountType: z.enum(["percent", "fixed"]),
    discountValue: z.coerce.number().positive("Discount value must be greater than 0"),
    minSubtotal: z.coerce.number().min(0, "Minimum subtotal cannot be negative"),
    expiryDate: z.string().min(1, "Choose an expiry date"),
    usageLimit: z.coerce.number().int().min(1, "Usage limit must be at least 1"),
    isActive: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.discountType === "percent" && values.discountValue > 100) {
      ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Percent discount cannot exceed 100%" });
    }
    const expiry = new Date(values.expiryDate);
    if (Number.isNaN(expiry.getTime())) {
      ctx.addIssue({ code: "custom", path: ["expiryDate"], message: "Enter a valid expiry date" });
    }
  });

interface CouponFormState {
  code: string;
  discountType: "percent" | "fixed";
  discountValue: string;
  minSubtotal: string;
  expiryDate: string;
  usageLimit: string;
  isActive: boolean;
}

const emptyForm: CouponFormState = {
  code: "",
  discountType: "percent",
  discountValue: "",
  minSubtotal: "0",
  expiryDate: "",
  usageLimit: "100",
  isActive: true,
};

function toFormState(coupon: AnyRecord): CouponFormState {
  const expiry = coupon.expiryDate ? new Date(coupon.expiryDate as string) : null;
  return {
    code: text(coupon.code, ""),
    discountType: coupon.discountType === "fixed" ? "fixed" : "percent",
    discountValue: coupon.discountValue !== undefined ? String(coupon.discountValue) : "",
    minSubtotal: coupon.minSubtotal !== undefined ? String(coupon.minSubtotal) : "0",
    expiryDate: expiry && !Number.isNaN(expiry.getTime()) ? expiry.toISOString().slice(0, 10) : "",
    usageLimit: coupon.usageLimit !== undefined ? String(coupon.usageLimit) : "100",
    isActive: coupon.isActive !== false,
  };
}

function CouponForm({
  initial,
  codeLocked,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial: CouponFormState;
  codeLocked?: boolean;
  submitLabel: string;
  busy: boolean;
  onSubmit: (payload: AnyRecord) => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState<CouponFormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = couponSchema.safeParse({ ...form, code: form.code.trim().toUpperCase() });
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error));
      return;
    }
    setErrors({});
    onSubmit({
      ...parsed.data,
      expiryDate: new Date(`${parsed.data.expiryDate}T23:59:59`).toISOString(),
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Coupon code" error={errors.code} hint={codeLocked ? "Codes cannot be renamed — create a new coupon instead." : "Buyers type this at checkout."}>
        <Input
          value={form.code}
          disabled={codeLocked}
          onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
          placeholder="WELCOME20"
          className="uppercase"
        />
      </Field>
      <Field label="Discount type" error={errors.discountType}>
        <Select
          value={form.discountType}
          onChange={(event) => setForm({ ...form, discountType: event.target.value as "percent" | "fixed" })}
        >
          <option value="percent">Percent off (%)</option>
          <option value="fixed">Fixed amount off (USD)</option>
        </Select>
      </Field>
      <Field label={form.discountType === "percent" ? "Discount percent" : "Discount amount (USD)"} error={errors.discountValue}>
        <Input value={form.discountValue} onChange={(event) => setForm({ ...form, discountValue: event.target.value })} placeholder="20" type="number" min="0" step="0.01" inputMode="decimal" />
      </Field>
      <Field label="Minimum subtotal (USD)" error={errors.minSubtotal}>
        <Input value={form.minSubtotal} onChange={(event) => setForm({ ...form, minSubtotal: event.target.value })} placeholder="0" type="number" min="0" step="0.01" inputMode="decimal" />
      </Field>
      <Field label="Expiry date" error={errors.expiryDate}>
        <Input value={form.expiryDate} onChange={(event) => setForm({ ...form, expiryDate: event.target.value })} type="date" />
      </Field>
      <Field label="Usage limit" error={errors.usageLimit} hint="Total times this coupon can be redeemed.">
        <Input value={form.usageLimit} onChange={(event) => setForm({ ...form, usageLimit: event.target.value })} placeholder="100" type="number" min="1" step="1" inputMode="numeric" />
      </Field>
      <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-cream px-4 py-3 sm:col-span-2">
        <input
          type="checkbox"
          checked={form.isActive}
          onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
          className="h-5 w-5 accent-[#6c4cf1]"
        />
        <span className="text-sm font-bold text-ink">Active — buyers can use this coupon at checkout</span>
      </label>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <PrimaryButton type="submit" disabled={busy}>
          <TicketPercent className="h-4 w-4" /> {busy ? "Saving…" : submitLabel}
        </PrimaryButton>
        {onCancel && (
          <SecondaryButton type="button" onClick={onCancel} disabled={busy}>
            Cancel
          </SecondaryButton>
        )}
      </div>
    </form>
  );
}

export default function AdminCouponsPage() {
  const { data, error, loading, reload } = useApi<AnyRecord[]>("/admin/coupons", { requireRole: "admin" });
  const coupons = asArray<AnyRecord>(data);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AnyRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [acting, setActing] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  async function createCoupon(payload: AnyRecord) {
    setBusy(true);
    try {
      await apiData("/admin/coupons", { method: "POST", body: JSON.stringify(payload) });
      toast.success(`Coupon ${text(payload.code)} created`);
      setCreating(false);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function updateCoupon(payload: AnyRecord) {
    if (!editing) return;
    setBusy(true);
    try {
      await apiData(`/admin/coupons/${encodeURIComponent(text(editing.code, ""))}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      toast.success(`Coupon ${text(editing.code)} updated`);
      setEditing(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(coupon: AnyRecord) {
    const nextActive = coupon.isActive === false;
    if (!window.confirm(`${nextActive ? "Activate" : "Deactivate"} coupon ${text(coupon.code)}?`)) return;
    setActing(text(coupon.code, ""));
    try {
      await apiData(`/admin/coupons/${encodeURIComponent(text(coupon.code, ""))}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextActive }),
      });
      toast.success(nextActive ? "Coupon activated" : "Coupon deactivated");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setActing(null);
    }
  }

  async function deleteCoupon(coupon: AnyRecord) {
    if (!window.confirm(`Delete coupon ${text(coupon.code)} permanently?`)) return;
    setActing(text(coupon.code, ""));
    try {
      await apiData(`/admin/coupons/${encodeURIComponent(text(coupon.code, ""))}`, { method: "DELETE" });
      toast.success("Coupon deleted");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setActing(null);
    }
  }

  return (
    <DashboardShell role="admin" title="Coupons" subtitle="Create and manage checkout discount codes.">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold text-slate-500">
          {coupons.length} coupon{coupons.length === 1 ? "" : "s"} · {coupons.filter((coupon) => coupon.isActive !== false).length} active
        </p>
        <PrimaryButton type="button" onClick={() => setCreating((value) => !value)}>
          <PlusCircle className="h-4 w-4" /> {creating ? "Close form" : "Create coupon"}
        </PrimaryButton>
      </div>

      {creating && (
        <Panel title="Create coupon" subtitle="Codes are stored uppercase and validated again at checkout." className="mb-6">
          <CouponForm initial={emptyForm} submitLabel="Create coupon" busy={busy} onSubmit={createCoupon} onCancel={() => setCreating(false)} />
        </Panel>
      )}

      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && coupons.length === 0 && (
        <EmptyState title="No coupons yet" message="Create your first discount code to run a promotion." />
      )}
      {!loading && !error && coupons.length > 0 && (
        <TableWrap>
          <thead>
            <tr>
              <th className={thClass}>Code</th>
              <th className={thClass}>Discount</th>
              <th className={thClass}>Min subtotal</th>
              <th className={thClass}>Usage</th>
              <th className={thClass}>Expiry</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((coupon) => {
              const expired = coupon.expiryDate ? new Date(coupon.expiryDate as string).getTime() < now : false;
              const exhausted = num(coupon.usageLimit) > 0 && num(coupon.usedCount) >= num(coupon.usageLimit);
              return (
                <tr key={idOf(coupon) || text(coupon.code, "")} className="hover:bg-cream/60">
                  <td className={`${tdClass} font-mono font-extrabold text-ink`}>{text(coupon.code)}</td>
                  <td className={tdClass}>
                    {coupon.discountType === "percent" ? `${num(coupon.discountValue)}% off` : `${money(num(coupon.discountValue))} off`}
                  </td>
                  <td className={tdClass}>{money(num(coupon.minSubtotal))}</td>
                  <td className={tdClass}>
                    {num(coupon.usedCount)} / {num(coupon.usageLimit) || "∞"}
                    {exhausted && <span className="block text-xs font-bold text-red-600">Limit reached</span>}
                  </td>
                  <td className={tdClass}>
                    {dateText(coupon.expiryDate as string)}
                    {expired && <span className="block text-xs font-bold text-red-600">Expired</span>}
                  </td>
                  <td className={tdClass}>
                    {coupon.isActive === false ? <Badge tone="slate">Inactive</Badge> : <StatusBadge status="active" />}
                  </td>
                  <td className={tdClass}>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditing(coupon)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-violet/10 px-3.5 py-2 text-xs font-extrabold text-violet transition hover:bg-violet/20"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        disabled={acting === text(coupon.code, "")}
                        onClick={() => toggleActive(coupon)}
                        className="rounded-full bg-cream px-3.5 py-2 text-xs font-extrabold text-slate-700 transition hover:text-ink disabled:opacity-50"
                      >
                        {coupon.isActive === false ? "Activate" : "Deactivate"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete coupon ${text(coupon.code)}`}
                        disabled={acting === text(coupon.code, "")}
                        onClick={() => deleteCoupon(coupon)}
                        className="grid h-8 w-8 place-items-center rounded-full bg-red-100 text-red-700 transition hover:bg-red-200 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}

      <Modal open={Boolean(editing)} title="Edit coupon" subtitle={editing ? text(editing.code) : undefined} onClose={() => setEditing(null)} wide>
        {editing && (
          <CouponForm
            key={text(editing.code, "")}
            initial={toFormState(editing)}
            codeLocked
            submitLabel="Save coupon"
            busy={busy}
            onSubmit={updateCoupon}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>
    </DashboardShell>
  );
}
