"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RotateCcw, ShoppingCart, XCircle } from "lucide-react";
import { shortId } from "@/lib/format";
import { ArrowLink, Badge, LoadingState } from "@/components/ui";

function PaymentCancelledContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") ?? searchParams.get("order_id");
  const tranId = searchParams.get("tran_id") ?? searchParams.get("tranId");

  return (
    <section className="container-x py-12 sm:py-16">
      <div className="card mx-auto max-w-2xl p-6 text-center sm:p-10">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-100 text-amber-600">
          <XCircle className="h-8 w-8" />
        </span>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-ink">Payment cancelled</h1>
        <div className="mt-3 flex justify-center">
          <Badge tone="amber">Cancelled</Badge>
        </div>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
          You cancelled this payment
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
          ) : null}{" "}
          before it was completed, so nothing was charged and no downloads were unlocked.
        </p>
        <p className="mx-auto mt-4 flex max-w-md items-start justify-center gap-2 text-sm leading-6 text-slate-500">
          <ShoppingCart className="mt-1 h-4 w-4 shrink-0 text-violet" />
          Your cart is preserved — pick up right where you left off whenever you are ready, with either gateway.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ArrowLink href="/checkout">
            <RotateCcw className="h-4 w-4" /> Return to checkout
          </ArrowLink>
          <Link href="/explore" className="btn-secondary">
            Explore products
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function PaymentCancelledPage() {
  return (
    <Suspense
      fallback={
        <section className="container-x py-16">
          <LoadingState label="Loading payment result…" />
        </section>
      }
    >
      <PaymentCancelledContent />
    </Suspense>
  );
}
