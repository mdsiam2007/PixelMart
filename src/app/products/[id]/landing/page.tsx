"use client";

/**
 * Cinematic landing page for one product: /products/[id]/landing
 * A separate, shareable route (direct URL + reload safe) that auto-fills
 * the 5-chapter Scroll Story from the product's real data. The product
 * details page itself is unchanged apart from a button linking here.
 * Buy/cart/wishlist actions reuse the same rules as the details page:
 * guests are sent to login and returned, only buyers can purchase.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Moon, Sun, Zap } from "lucide-react";
import { toast } from "sonner";
import { useSessionUser } from "@/lib/auth-client";
import { effectivePrice, money } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ProductLanding } from "@/components/product-landing";
import { useShop } from "@/components/providers";
import { EmptyState, Skeleton } from "@/components/ui";
import { useTheme } from "@/components/theme";

function LandingSkeleton() {
  return (
    <section className="bg-[#0b0a14] text-white" aria-busy="true" aria-label="Loading product landing">
      <div className="container-x py-14 sm:py-20">
        <Skeleton className="h-4 w-44 !bg-white/10" />
        <div className="mt-10 grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Skeleton className="h-4 w-36 !bg-white/10" />
            <Skeleton className="mt-5 h-14 w-full !bg-white/10" />
            <Skeleton className="mt-3 h-14 w-2/3 !bg-white/10" />
            <Skeleton className="mt-6 h-5 w-4/5 !bg-white/10" />
            <Skeleton className="mt-8 h-12 w-72 !rounded-full !bg-white/10" />
          </div>
          <Skeleton className="aspect-[4/3] w-full !rounded-[1.8rem] !bg-white/10" />
        </div>
      </div>
    </section>
  );
}

export default function ProductLandingPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const { user, isPending } = useSessionUser();
  const { dark, toggle: toggleTheme } = useTheme();
  const { addToCart, compareIds, toggleCompare, wishlistIds, toggleWishlist } = useShop();
  const productState = useApi<Product>(id ? `/products/${encodeURIComponent(id)}` : null);
  const product = productState.data;
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const reviews = useMemo(() => product?.reviews ?? [], [product]);

  if (productState.loading) return <LandingSkeleton />;

  if (!product) {
    const notFound = !productState.error || /not found/i.test(productState.error);
    return (
      <section className="container-x py-16">
        <EmptyState
          title={notFound ? "Product not found" : "We could not load this product"}
          message={
            notFound
              ? "This product may have been removed, archived, or the link may be incorrect."
              : (productState.error ?? "Something went wrong. Please try again.")
          }
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/explore" className="btn-primary">
                Explore Products
              </Link>
              {!notFound && (
                <button type="button" onClick={() => void productState.reload()} className="btn-secondary">
                  Try Again
                </button>
              )}
            </div>
          }
        />
      </section>
    );
  }

  const isOwnProduct = Boolean(user && product.sellerId === user.id);
  const price = effectivePrice(product);

  function requireBuyer(action: "buy" | "cart"): boolean {
    if (isPending) return false;
    if (!user) {
      if (action === "buy") {
        addToCart(product!, true);
        toast.success("Added to cart — log in to complete checkout");
        router.push(`/login?redirect=${encodeURIComponent("/checkout")}`);
      } else {
        router.push(`/login?redirect=${encodeURIComponent(`/products/${product!.id}/landing`)}`);
      }
      return false;
    }
    if (isOwnProduct) {
      toast.error("This is your own product — buyers see the purchase options here");
      return false;
    }
    if (user.role !== "buyer") {
      toast.error("Purchasing is available for buyer accounts");
      return false;
    }
    return true;
  }

  function buyNow() {
    if (!requireBuyer("buy")) return;
    addToCart(product!, true);
    router.push("/checkout");
  }

  function addCart() {
    if (!requireBuyer("cart")) return;
    addToCart(product!);
  }

  async function toggleWishlistHandler() {
    if (isPending) return;
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(`/products/${product!.id}/landing`)}`);
      return;
    }
    if (user.role !== "buyer") {
      toast.error("Wishlist is available for buyer accounts");
      return;
    }
    setWishlistBusy(true);
    try {
      await toggleWishlist(product!.id);
    } finally {
      setWishlistBusy(false);
    }
  }

  return (
    <>
      {/* Minimal landing top bar (no site header/footer on this route) */}
      <div className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0a14]/92 text-white backdrop-blur-xl dark:bg-[#070612]/95">
        <div className="container-x flex h-14 items-center gap-3">
          <Link
            href={`/products/${product.id}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-1.5 text-[13px] font-extrabold transition hover:border-white/70"
          >
            <ArrowLeft className="h-4 w-4" /> <span className="min-[430px]:hidden">Back</span><span className="hidden min-[430px]:inline">Product details</span>
          </Link>
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-white/70">{product.name}</span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={dark}
            title={dark ? "Light mode" : "Dark mode"}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition hover:border-white/70 hover:bg-white/20 active:scale-95"
          >
            {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
          {!isOwnProduct && (
            <button
              type="button"
              onClick={buyNow}
              disabled={isPending}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#ffffff] px-4 py-2 text-[13px] font-extrabold text-[#16142b] transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              <Zap className="h-4 w-4 text-coral" /> Buy — {money(price)}
            </button>
          )}
        </div>
      </div>
      <ProductLanding
        product={product}
        reviews={reviews}
        isOwnProduct={isOwnProduct}
        inWishlist={wishlistIds.includes(product.id)}
        inCompare={compareIds.includes(product.id)}
        wishlistBusy={wishlistBusy}
        sessionPending={isPending}
        onBuy={buyNow}
        onAddCart={addCart}
        onToggleWishlist={() => void toggleWishlistHandler()}
        onToggleCompare={() => toggleCompare(product.id)}
      />
    </>
  );
}
