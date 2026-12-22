"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleAlert, RotateCcw, ShoppingCart } from "lucide-react";
import { shortId } from "@/lib/format";
import { ArrowLink, Badge, LoadingState } from "@/components/ui";

function PaymentFailedContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") ?? searchParams.get("order_id");
  const tranId = searchParams.get("tran_id") ?? searchParams.get("tranId");
  const reason = searchParams.get("reason") ?? searchParams.get("error");

  return (
    <section className="container-x py-12 sm:py-16">
      <div className="card mx-auto max-w-2xl p-6 text-center sm:p-10">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-red-100 text-red-500">
          <CircleAlert className="h-8 w-8" />
        </span>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-ink">Payment failed</h1>
        <div className="mt-3 flex justify-center">
          <Badge tone="red">Failed</Badge>
        </div>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
          The gateway could not complete this payment
          {orderId ? (
            <>
              {" "}
              for order <strong className="text-ink">{shortId(orderId)}</strong>
            </>
          ) : null}
          {tranId ? (
            <>
              {" "}
              (transaction <strong className="text-ink">{tranId}</strong>)
            </>
          ) : null}
          . No downloads were unlocked, and you should not have been charged — if a charge does appear, it is normally reversed by your bank or
          mobile-banking provider.
        </p>
        {reason && (
          <p role="alert" className="mx-auto mt-4 max-w-md rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {reason}
          </p>
        )}
        <p className="mx-auto mt-4 flex max-w-md items-start justify-center gap-2 text-sm leading-6 text-slate-500">
          <ShoppingCart className="mt-1 h-4 w-4 shrink-0 text-violet" />
          Your cart is exactly as you left it, so you can retry right away or switch to the other gateway.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ArrowLink href="/checkout">
            <RotateCcw className="h-4 w-4" /> Retry checkout
          </ArrowLink>
          <Link href="/explore" className="btn-secondary">
            Explore products
          </Link>
          <Link href="/dashboard/buyer/purchases" className="btn-secondary">
            My purchases
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function PaymentFailedPage() {
  return (
    <Suspense
      fallback={
        <section className="container-x py-16">
          <LoadingState label="Loading payment result…" />
        </section>
      }
    >
      <PaymentFailedContent />
    </Suspense>
  );
}
