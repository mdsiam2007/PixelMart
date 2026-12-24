"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BadgeCheck, Heart, Scale, ShoppingCart, X, Zap } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { effectivePrice, money } from "@/lib/format";
import { useSessionUser } from "@/lib/auth-client";
import { useShop } from "./providers";
import { Badge, Stars } from "./ui";

/**
 * Quick View modal: preview a product without leaving the listing page.
 * Esc / overlay close, body scroll lock, Framer Motion entrance.
 *
 * Rendered through a portal to document.body: callers mount this inside
 * product cards, whose motion transform + overflow-hidden would otherwise
 * become the containing block for the fixed overlay and squeeze/clip the
 * modal to the card's narrow column on desktop.
 */
export function QuickViewModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const router = useRouter();
  const { user, isPending } = useSessionUser();
  const { addToCart, compareIds, toggleCompare, wishlistIds, toggleWishlist } = useShop();
  const [imageIndex, setImageIndex] = useState(0);
  const [prevId, setPrevId] = useState<string | null>(null);
  // Portal target (document.body) only exists after mount; SSR renders null.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (prevId !== (product?.id ?? null)) {
    setPrevId(product?.id ?? null);
    setImageIndex(0);
  }

  useEffect(() => {
    if (!product) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      body.style.overflow = previousOverflow;
    };
  }, [product, onClose]);

  const gallery = product
    ? Array.from(new Set([product.thumbnailUrl, ...(product.previewImages ?? [])].filter(Boolean)))
    : [];
  const price = product ? effectivePrice(product) : 0;
  const hasDiscount = Boolean(product?.discountPrice && product.discountPrice < product.regularPrice);
  const saved = product ? wishlistIds.includes(product.id) : false;
  const inCompare = product ? compareIds.includes(product.id) : false;

  function requireBuyer(action: "buy" | "cart" | "wishlist"): boolean {
    if (!product || isPending) return false;
    if (!user) {
      if (action === "buy") {
        addToCart(product, true);
        toast.success("Added to cart — log in to complete checkout");
        onClose();
        router.push(`/login?redirect=${encodeURIComponent("/checkout")}`);
      } else {
        onClose();
        router.push(`/login?redirect=${encodeURIComponent(`/products/${product.id}`)}`);
      }
      return false;
    }
    if (user.role !== "buyer") {
      toast.error(action === "wishlist" ? "Wishlist is available for buyer accounts" : "Purchasing is available for buyer accounts");
      return false;
    }
    return true;
  }

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {product && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/50 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view: ${product.name}`}
        >
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="relative flex max-h-full w-full flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-2xl sm:max-w-3xl md:max-w-4xl lg:max-w-5xl"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Pinned close — always reachable while the body scrolls. */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="absolute right-3 top-3 z-10 rounded-full bg-white/95 p-2 text-slate-600 shadow-md backdrop-blur transition hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="modal-scroll min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain">
              <div className="grid sm:grid-cols-2">
                <div className="relative">
                  <div className="relative aspect-[16/10] bg-violet/10 sm:aspect-auto sm:h-full sm:min-h-[320px] md:min-h-[420px]">
                    <Image
                      src={gallery[Math.min(imageIndex, gallery.length - 1)] || product.thumbnailUrl}
                      alt={product.name}
                      fill
                      draggable={false}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 512px"
                      className="pointer-events-none select-none object-cover"
                    />
                    <span className="absolute left-3 top-3">
                      <Badge tone="violet">{product.categoryName || product.fileType}</Badge>
                    </span>
                    {hasDiscount && (
                      <span className="absolute bottom-3 left-3">
                        <Badge tone="coral">{Math.round((1 - price / product.regularPrice) * 100)}% off</Badge>
                      </span>
                    )}
                  </div>
                  {gallery.length > 1 && (
                    <div className="absolute bottom-3 right-3 flex gap-1.5">
                      {gallery.slice(0, 4).map((src, index) => (
                        <button
                          key={src}
                          type="button"
                          onClick={() => setImageIndex(index)}
                          aria-label={`Preview image ${index + 1}`}
                          className={`relative h-10 w-14 overflow-hidden rounded-lg ring-2 transition ${index === imageIndex ? "ring-violet" : "ring-white/70 hover:ring-white"}`}
                        >
                          <Image src={src} alt="" fill draggable={false} sizes="56px" className="pointer-events-none select-none object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative flex flex-col p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7 lg:p-9">
                  <h2 className="pr-10 text-xl font-extrabold leading-7 tracking-tight text-ink lg:text-2xl lg:leading-8">{product.name}</h2>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      by <span className="font-bold text-ink/75">{product.sellerName || "PixelMart Creator"}</span>
                      {product.sellerVerified && <BadgeCheck className="h-4 w-4 text-violet" />}
                    </span>
                    <Stars rating={product.averageRating} count={product.reviewCount} />
                    {typeof product.totalSales === "number" && product.totalSales > 0 && (
                      <span className="font-semibold">{product.totalSales} sales</span>
                    )}
                  </p>
                  <p className="mt-3 line-clamp-4 text-sm leading-6 text-slate-500">{product.shortDescription}</p>
                  <p className="mt-4 flex flex-wrap items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-ink">{money(price)}</span>
                    {hasDiscount && <span className="font-semibold text-slate-400 line-through">{money(product.regularPrice)}</span>}
                    <span className="text-xs font-bold uppercase text-slate-400">{product.fileType} · Instant download</span>
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        if (!requireBuyer("buy")) return;
                        addToCart(product, true);
                        onClose();
                        router.push("/checkout");
                      }}
                      className="btn-primary w-full !py-3"
                    >
                      <Zap className="h-4 w-4" /> Buy Now
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        if (!requireBuyer("cart")) return;
                        addToCart(product);
                      }}
                      className="btn-secondary w-full !py-3"
                    >
                      <ShoppingCart className="h-4 w-4 text-violet" /> Add to Cart
                    </button>
                    <button
                      type="button"
                      aria-pressed={saved}
                      onClick={() => {
                        if (!requireBuyer("wishlist")) return;
                        void toggleWishlist(product.id);
                      }}
                      className={saved ? "btn-secondary w-full !border-coral/50 !bg-coral/10 !py-2.5 !text-sm" : "btn-secondary w-full !py-2.5 !text-sm"}
                    >
                      <Heart className="h-4 w-4 text-coral" fill={saved ? "currentColor" : "none"} />
                      {saved ? "Saved" : "Wishlist"}
                    </button>
                    <button
                      type="button"
                      aria-pressed={inCompare}
                      onClick={() => toggleCompare(product.id)}
                      className={inCompare ? "btn-primary w-full !py-2.5 !text-sm" : "btn-secondary w-full !py-2.5 !text-sm"}
                    >
                      <Scale className="h-4 w-4" /> {inCompare ? "Comparing" : "Compare"}
                    </button>
                  </div>

                  <Link
                    href={`/products/${product.id}`}
                    onClick={onClose}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-violet transition hover:gap-2.5"
                  >
                    View Full Details <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
