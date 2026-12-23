"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CircleAlert, CreditCard, Landmark, LoaderCircle, LockKeyhole, Minus, Plus, ShieldCheck, ShoppingCart, TicketPercent, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { ApiError, apiData, errorMessage } from "@/lib/api";
import { money } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { Guard } from "@/components/guard";
import { useShop } from "@/components/providers";
import { ArrowLink, EmptyState, Field, Input, SectionHeading } from "@/components/ui";
import { zodFieldErrors } from "@/components/auth-card";

type Gateway = "stripe" | "sslcommerz";

interface AppliedCoupon {
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  discountAmount: number;
  subtotal: number;
  total: number;
  cartKey: string;
}

const couponCodeSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || /^[A-Za-z0-9_-]{3,32}$/.test(value), "Coupon codes are 3–32 letters, numbers, dashes or underscores");

const checkoutSchema = z.object({
  couponCode: couponCodeSchema,
  gateway: z.enum(["stripe", "sslcommerz"], { message: "Choose a payment gateway" }),
  items: z
    .array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(5) }))
    .min(1, "Your cart is empty"),
});

const gateways: Array<{ id: Gateway; name: string; currency: string; text: string; icon: typeof CreditCard }> = [
  {
    id: "stripe",
    name: "Stripe",
    currency: "USD",
    text: "Pay by international card in US dollars on Stripe's secure checkout.",
    icon: CreditCard,
  },
  {
    id: "sslcommerz",
    name: "SSLCommerz",
    currency: "BDT",
    text: "Pay with bKash, Nagad, Rocket or local cards. The server converts your total to Bangladeshi taka.",
    icon: Landmark,
  },
];

function CheckoutContent() {
  const { cart, removeFromCart, setQuantity, subtotal, cartCount } = useShop();
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [gateway, setGateway] = useState<Gateway>("stripe");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const revalidatingKey = useRef<string | null>(null);

  const cartItems = useMemo(
    () => cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
    [cart],
  );
  const cartKey = useMemo(
    () => cartItems.map((item) => `${item.productId}:${item.quantity}`).sort().join("|"),
    [cartItems],
  );
  // Only trust the preview while it matches the current cart; a cart change
  // triggers revalidation below instead of showing a stale discount.
  const activeCoupon = appliedCoupon && appliedCoupon.cartKey === cartKey ? appliedCoupon : null;
  const displaySubtotal = activeCoupon ? activeCoupon.subtotal : subtotal;
  const discountAmount = activeCoupon ? activeCoupon.discountAmount : 0;
  const total = activeCoupon ? activeCoupon.total : subtotal;
  const couponFormatValid = couponCodeSchema.safeParse(couponCode).success && couponCode.trim().length > 0;

  async function validateCoupon(code: string, key: string): Promise<AppliedCoupon> {
    const result = await apiData<Omit<AppliedCoupon, "cartKey">>("/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code, items: cartItems }),
    });
    return { ...result, cartKey: key };
  }

  async function applyCoupon() {
    const code = couponCode.trim().toUpperCase();
    if (!couponFormatValid || applyingCoupon || submitting) return;
    setCouponError(null);
    setApplyingCoupon(true);
    try {
      const applied = await validateCoupon(code, cartKey);
      setAppliedCoupon(applied);
      setCouponCode(applied.code);
      toast.success(`${applied.code} applied — you save ${money(applied.discountAmount)}`);
    } catch (error) {
      const message = errorMessage(error);
      setAppliedCoupon(null);
      setCouponError(message);
      toast.error(message);
    } finally {
      setApplyingCoupon(false);
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError(null);
    toast.success("Coupon removed");
  }

  // Cart changed after a coupon was applied: revalidate against the new
  // cart so the preview never shows a stale discount; clear if it no
  // longer qualifies (e.g. below the coupon's minimum subtotal).
  useEffect(() => {
    if (!appliedCoupon || appliedCoupon.cartKey === cartKey || cart.length === 0) return;
    const attemptKey = `${appliedCoupon.code}|${cartKey}`;
    if (revalidatingKey.current === attemptKey) return;
    revalidatingKey.current = attemptKey;
    let cancelled = false;
    setApplyingCoupon(true);
    validateCoupon(appliedCoupon.code, cartKey)
      .then((applied) => {
        if (!cancelled) setAppliedCoupon(applied);
      })
      .catch((error) => {
        if (cancelled) return;
        setAppliedCoupon(null);
        setCouponError(errorMessage(error));
        toast.error(`Coupon removed: ${errorMessage(error)}`);
      })
      .finally(() => {
        if (!cancelled) setApplyingCoupon(false);
      });
    return () => {
      cancelled = true;
    };
    // validateCoupon reads the current cartItems, which cartKey captures.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appliedCoupon, cartKey, cart.length]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (couponCode.trim() && !activeCoupon) {
      const message = "Apply your coupon first to see the discount, or clear the code to pay without it.";
      setCouponError(message);
      toast.error(message);
      return;
    }
    const parsed = checkoutSchema.safeParse({
      couponCode: activeCoupon ? activeCoupon.code : "",
      gateway,
      items: cartItems,
    });
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const result = await apiData<AnyRecord>("/orders/checkout", {
        method: "POST",
        body: JSON.stringify({
          items: parsed.data.items,
          gateway: parsed.data.gateway,
          ...(parsed.data.couponCode ? { couponCode: parsed.data.couponCode.toUpperCase() } : {}),
        }),
      });
      const checkoutUrl = typeof result?.checkoutUrl === "string" ? result.checkoutUrl : "";
      if (!/^https?:\/\//i.test(checkoutUrl)) {
        throw new Error("The payment gateway did not return a checkout link. Your cart is saved — please try again.");
      }
      // Keep the cart until payment succeeds: if the gateway fails or the
      // buyer cancels, they can retry without rebuilding their cart. The
      // payment success page clears it.
      toast.success("Redirecting to secure payment…");
      window.location.href = checkoutUrl;
    } catch (error) {
      const message =
        error instanceof ApiError && error.status === 503
          ? `${gateway === "stripe" ? "Stripe" : "SSLCommerz"} payments are not configured yet. Please choose the other gateway or try again later — your cart is saved.`
          : errorMessage(error);
      setFormError(message);
      toast.error(message);
      setSubmitting(false);
    }
  }

  if (cart.length === 0) {
    return (
      <section className="container-x py-10 sm:py-14">
        <SectionHeading eyebrow="Checkout" title="Your cart" message="Review your digital products and pay securely." />
        <EmptyState
          title="Your cart is empty"
          message="Add a UI kit, template, source code pack or e-book from the marketplace and it will show up here."
          action={<ArrowLink href="/explore">Explore products</ArrowLink>}
        />
      </section>
    );
  }

  return (
    <section className="container-x py-10 sm:py-14">
      <SectionHeading
        eyebrow="Checkout"
        title="Review & pay"
        message={`${cartCount} item${cartCount === 1 ? "" : "s"} in your cart. Downloads unlock instantly after payment is confirmed.`}
      />

      <form onSubmit={onSubmit} noValidate className="grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <h2 className="flex items-center gap-2 border-b border-ink/[0.06] px-5 py-4 font-extrabold text-ink sm:px-6">
              <ShoppingCart className="h-5 w-5 text-violet" /> Cart items
            </h2>
            <ul className="divide-y divide-ink/[0.05]">
              {cart.map((item) => (
                <li key={item.productId} className="flex gap-4 px-5 py-4 sm:px-6">
                  <Link href={`/products/${item.productId}`} className="shrink-0 overflow-hidden rounded-2xl bg-violet/10">
                    {/* Cart thumbnails can come from any seller-provided URL, so a plain img avoids remote-host config failures. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.thumbnailUrl} alt={item.name} className="h-20 w-24 object-cover sm:h-24 sm:w-32" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/products/${item.productId}`} className="line-clamp-2 font-extrabold leading-6 text-ink hover:text-violet">
                      {item.name}
                    </Link>
                    {(item.sellerName || item.categoryName) && (
                      <p className="mt-0.5 truncate text-xs font-semibold text-slate-400">
                        {[item.categoryName, item.sellerName ? `by ${item.sellerName}` : null].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="inline-flex items-center rounded-full border border-ink/10 bg-cream/70">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.productId, item.quantity - 1)}
                          disabled={item.quantity <= 1 || submitting}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="grid h-8 w-8 place-items-center rounded-full text-ink transition hover:bg-white disabled:opacity-35"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-6 text-center text-sm font-extrabold" aria-label={`Quantity ${item.quantity}`}>
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.productId, item.quantity + 1)}
                          disabled={item.quantity >= 5 || submitting}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="grid h-8 w-8 place-items-center rounded-full text-ink transition hover:bg-white disabled:opacity-35"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        disabled={submitting}
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-red-500 transition hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-extrabold text-ink">{money(item.price * item.quantity)}</p>
                    {item.quantity > 1 && <p className="mt-0.5 text-xs text-slate-400">{money(item.price)} each</p>}
                    {item.regularPrice > item.price && (
                      <p className="mt-0.5 text-xs font-semibold text-slate-400 line-through">{money(item.regularPrice * item.quantity)}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-ink/[0.06] px-5 py-4 sm:px-6">
              <Link href="/explore" className="text-sm font-extrabold text-violet hover:underline">
                Continue shopping
              </Link>
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-extrabold text-ink">
              <TicketPercent className="h-5 w-5 text-coral" /> Coupon code
            </h2>
            <div className="mt-4">
              {activeCoupon ? (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                    <TicketPercent className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold text-emerald-700">
                      {activeCoupon.code} applied
                      {activeCoupon.discountType === "percent" ? ` — ${activeCoupon.discountValue}% off` : ""}
                    </p>
                    <p className="text-sm font-semibold text-emerald-600">
                      You save {money(activeCoupon.discountAmount)} on this order.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    disabled={submitting || applyingCoupon}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-extrabold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              ) : (
                <Field
                  label="Have a coupon? (optional)"
                  error={couponError ?? errors.couponCode}
                  hint="Apply the code to see your discount and final total before you pay."
                >
                  <div className="flex gap-2">
                    <Input
                      value={couponCode}
                      onChange={(event) => {
                        setCouponCode(event.target.value.toUpperCase());
                        setCouponError(null);
                        if (appliedCoupon) setAppliedCoupon(null);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          void applyCoupon();
                        }
                      }}
                      placeholder="e.g. WELCOME10"
                      autoComplete="off"
                      disabled={submitting || applyingCoupon}
                      aria-invalid={Boolean(couponError ?? errors.couponCode) || undefined}
                      className="min-w-0 flex-1 uppercase placeholder:normal-case"
                    />
                    <button
                      type="button"
                      onClick={() => void applyCoupon()}
                      disabled={!couponFormatValid || applyingCoupon || submitting}
                      className="btn-secondary shrink-0 !px-5"
                    >
                      {applyingCoupon ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                      {applyingCoupon ? "Applying…" : "Apply"}
                    </button>
                  </div>
                </Field>
              )}
              {applyingCoupon && appliedCoupon && !activeCoupon && (
                <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> Updating your coupon for the new cart…
                </p>
              )}
            </div>
          </div>

          <fieldset className="card p-5 sm:p-6">
            <legend className="float-left mb-4 flex items-center gap-2 font-extrabold text-ink">
              <LockKeyhole className="h-5 w-5 text-violet" /> Payment gateway
            </legend>
            <div className="clear-both grid gap-3 sm:grid-cols-2">
              {gateways.map((option) => {
                const selected = gateway === option.id;
                return (
                  <label
                    key={option.id}
                    className={`cursor-pointer rounded-3xl border-2 p-4 transition ${
                      selected ? "border-violet bg-violet/[0.04] shadow-[0_12px_30px_rgba(108,76,241,0.14)]" : "border-ink/[0.08] bg-white hover:border-violet/40"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="gateway"
                        value={option.id}
                        checked={selected}
                        onChange={() => setGateway(option.id)}
                        disabled={submitting}
                        className="h-4 w-4 shrink-0 accent-[#6c4cf1]"
                      />
                      <option.icon className={`h-6 w-6 ${selected ? "text-violet" : "text-slate-400"}`} />
                      <span className="font-extrabold text-ink">{option.name}</span>
                      <span className="ml-auto rounded-full bg-cream px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                        {option.currency}
                      </span>
                    </span>
                    <span className="mt-2.5 block text-sm leading-6 text-slate-500">{option.text}</span>
                  </label>
                );
              })}
            </div>
            {errors.gateway && <p className="mt-3 text-xs font-semibold text-red-600">{errors.gateway}</p>}
          </fieldset>
        </div>

        <aside className="card p-5 sm:p-6 lg:sticky lg:top-24">
          <h2 className="font-extrabold text-ink">Order summary</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Subtotal ({cartCount} item{cartCount === 1 ? "" : "s"})</dt>
              <dd className="font-extrabold text-ink">{money(displaySubtotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">
                Coupon discount{activeCoupon ? <span className="font-bold text-emerald-600"> ({activeCoupon.code})</span> : null}
              </dt>
              <dd className={activeCoupon ? "font-extrabold text-emerald-600" : "font-semibold text-slate-500"}>
                {activeCoupon ? `−${money(discountAmount)}` : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Gateway</dt>
              <dd className="font-semibold text-ink">
                {gateway === "stripe" ? "Stripe (USD)" : "SSLCommerz (BDT)"}
              </dd>
            </div>
          </dl>
          <div className="mt-5 flex items-end justify-between gap-3 border-t border-dashed border-ink/10 pt-5">
            <span className="text-sm font-bold text-slate-500">Total</span>
            <span className="text-right">
              {activeCoupon && (
                <span className="block text-sm font-semibold text-slate-400 line-through">{money(displaySubtotal)}</span>
              )}
              <span className="text-3xl font-extrabold tracking-tight text-ink">{money(total)}</span>
            </span>
          </div>
          {activeCoupon && (
            <p className="mt-2 text-xs font-semibold leading-5 text-emerald-600">
              {activeCoupon.code} saves you {money(discountAmount)} — this is the final amount you pay.
            </p>
          )}
          {gateway === "sslcommerz" && (
            <p className="mt-2 text-xs leading-5 text-slate-400">
              SSLCommerz charges in Bangladeshi taka (BDT); the server converts this USD total at checkout.
            </p>
          )}

          {formError && (
            <p role="alert" className="mt-5 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold leading-6 text-red-700">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
            </p>
          )}
          {errors.items && <p className="mt-3 text-xs font-semibold text-red-600">{errors.items}</p>}

          <button type="submit" disabled={submitting || applyingCoupon} className="btn-primary mt-6 w-full !py-3.5">
            {submitting ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <LockKeyhole className="h-4 w-4" />}
            {submitting ? "Starting secure payment…" : `Pay ${money(total)} with ${gateway === "stripe" ? "Stripe" : "SSLCommerz"}`}
          </button>
          <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            You will finish payment on the gateway&apos;s secure page. PixelMart never sees your card or mobile-banking details, and your cart stays
            saved if payment is cancelled.
          </p>
        </aside>
      </form>
    </section>
  );
}

export default function CheckoutPage() {
  return (
    <Guard role="buyer">
      <CheckoutContent />
    </Guard>
  );
}
