"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BadgeCheck, CircleAlert, Clock3, Download, LoaderCircle } from "lucide-react";
import { apiData, errorMessage, queryString } from "@/lib/api";
import { shortId } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useShop } from "@/components/providers";
import { ArrowLink, Badge, LoadingState } from "@/components/ui";

type VerifyState = "verifying" | "paid" | "pending" | "error" | "confirmed";

function paymentStatusOf(data: AnyRecord | null): string {
  if (!data) return "";
  const nested = (data.order ?? data.payment ?? {}) as AnyRecord;
  return String(data.paymentStatus ?? data.status ?? nested.paymentStatus ?? nested.status ?? "").toLowerCase();
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const { clearCart } = useShop();
  const sessionId = searchParams.get("session_id");
  const orderId = searchParams.get("orderId") ?? searchParams.get("order_id");
  const tranId = searchParams.get("tran_id") ?? searchParams.get("tranId");
  const [state, setState] = useState<VerifyState>(sessionId ? "verifying" : "confirmed");
  const [detail, setDetail] = useState<string | null>(null);
  const [verifiedOrderId, setVerifiedOrderId] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    if (!sessionId) {
      // SSLCommerz (and other redirect gateways) land here without a Stripe
      // session id — arriving on the success page confirms the purchase.
      clearCart();
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const data = await apiData<AnyRecord>(`/payments/stripe/verify${queryString({ session_id: sessionId })}`);
        if (cancelled) return;
        const status = paymentStatusOf(data);
        const resolvedOrderId = data?.orderId ?? data?.id ?? (data?.order as AnyRecord | undefined)?.id;
        if (typeof resolvedOrderId === "string") setVerifiedOrderId(resolvedOrderId);
        if (status === "paid" || status === "completed" || data?.paid === true) {
          clearCart();
          setState("paid");
        } else if (status === "failed" || status === "cancelled") {
          setState("error");
          setDetail("Stripe reported this payment as " + status + ". If you were charged, please contact support with your order details.");
        } else {
          setState("pending");
        }
      } catch (error) {
        if (cancelled) return;
        setState("error");
        setDetail(errorMessage(error));
      }
    })();
    return () => {
      cancelled = true;
    };
    // Runs once on arrival; clearCart identity is stable enough for this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const displayOrderId = verifiedOrderId ?? orderId ?? undefined;

  return (
    <section className="container-x py-12 sm:py-16">
      <div className="card mx-auto max-w-2xl p-6 text-center sm:p-10">
        {state === "verifying" && (
          <>
            <LoaderCircle className="mx-auto h-14 w-14 animate-spin text-violet" />
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-ink">Verifying your payment…</h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
              Stripe sent you back to PixelMart. We are confirming the payment with our server before unlocking your downloads — this only takes a
              moment.
            </p>
          </>
        )}

        {(state === "paid" || state === "confirmed") && (
          <>
            <BadgeCheck className="mx-auto h-16 w-16 text-emerald-500" />
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-ink">Payment successful</h1>
            <div className="mt-3 flex justify-center">
              <Badge tone="green">Paid</Badge>
            </div>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
              Thank you for your purchase. Your digital products are ready to download from your buyer dashboard
              {displayOrderId ? (
                <>
                  {" "}
                  (order <strong className="text-ink">{shortId(displayOrderId)}</strong>)
                </>
              ) : null}
              {tranId ? (
                <>
                  {" "}
                  · transaction <strong className="text-ink">{tranId}</strong>
                </>
              ) : null}
              .
            </p>
          </>
        )}

        {state === "pending" && (
          <>
            <Clock3 className="mx-auto h-14 w-14 text-amber-500" />
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-ink">Payment is being confirmed</h1>
            <div className="mt-3 flex justify-center">
              <Badge tone="amber">Pending</Badge>
            </div>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
              Your payment has not been marked as paid yet — this can take a short while. Check your purchases in a few minutes; your downloads
              unlock as soon as confirmation arrives. Your cart has been kept in case you need to retry.
            </p>
          </>
        )}

        {state === "error" && (
          <>
            <CircleAlert className="mx-auto h-14 w-14 text-coral" />
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-ink">We could not verify this payment</h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
              {detail || "Something went wrong while confirming your payment."} If money left your account, your order will still appear under My
              Purchases once the gateway confirms it — please check there before paying again.
            </p>
          </>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ArrowLink href="/dashboard/buyer/purchases">
            <Download className="h-4 w-4" /> View my purchases
          </ArrowLink>
          <Link href="/explore" className="btn-secondary">
            Explore more products
          </Link>
          {(state === "pending" || state === "error") && (
            <Link href="/checkout" className="btn-secondary">
              Back to checkout
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <section className="container-x py-16">
          <LoadingState label="Loading payment confirmation…" />
        </section>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
