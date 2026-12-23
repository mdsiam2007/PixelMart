"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, BadgeCheck, Eye, Heart, Scale } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { effectivePrice, money } from "@/lib/format";
import { useSessionUser } from "@/lib/auth-client";
import { useShop } from "./providers";
import { Badge, Stars } from "./ui";
import { QuickViewModal } from "./quick-view";

export function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const { user } = useSessionUser();
  const { compareIds, toggleCompare, wishlistIds, toggleWishlist } = useShop();
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [quickView, setQuickView] = useState(false);
  const price = effectivePrice(product);
  const saved = wishlistIds.includes(product.id);

  async function wishlist() {
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(`/products/${product.id}`)}`);
      return;
    }
    if (user.role !== "buyer") {
      toast.error("Wishlist is available for buyer accounts");
      return;
    }
    setWishlistBusy(true);
    try {
      await toggleWishlist(product.id);
    } finally {
      setWishlistBusy(false);
    }
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.35 }}
      className="group flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-ink/[0.06] bg-white shadow-[0_14px_38px_rgba(22,20,43,0.07)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_rgba(22,20,43,0.13)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-violet/10">
        <Image
          src={product.thumbnailUrl || "https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=900&q=80"}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3"><Badge tone="violet">{product.categoryName || product.fileType}</Badge></span>
        <button
          onClick={wishlist}
          disabled={wishlistBusy}
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={saved}
          title={saved ? "Saved — tap to remove" : "Save to wishlist"}
          className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full shadow-lg transition hover:scale-105 disabled:opacity-70 ${saved ? "bg-coral text-white" : "bg-white text-coral"}`}
        >
          <Heart className="h-4.5 w-4.5" fill={saved ? "currentColor" : "none"} />
        </button>
        <button
          onClick={() => setQuickView(true)}
          aria-label={`Quick view ${product.name}`}
          title="Quick view"
          className="absolute bottom-3 left-3 grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-lg transition hover:scale-105 hover:text-violet focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
        >
          <Eye className="h-4 w-4" />
        </button>
        <button
          onClick={() => toggleCompare(product.id)}
          aria-label="Compare product"
          className={`absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full shadow-lg transition hover:scale-105 ${compareIds.includes(product.id) ? "bg-violet text-white" : "bg-white text-ink"}`}
        >
          <Scale className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 min-h-12 text-[17px] font-extrabold leading-6 text-ink">{product.name}</h3>
        <div className="mt-2 flex items-center justify-between gap-3 text-sm">
          <span className="inline-flex min-w-0 items-center gap-1 truncate text-slate-500">
            by <span className="truncate font-bold text-ink/75">{product.sellerName || "PixelMart Creator"}</span>
            {product.sellerVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-violet" />}
          </span>
          <Stars rating={product.averageRating} count={product.reviewCount} />
        </div>
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">{product.shortDescription}</p>
        <div className="mt-auto pt-5">
          <p className="mb-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-ink">{money(price)}</span>
            {product.discountPrice && product.discountPrice < product.regularPrice && (
              <span className="text-sm font-semibold text-slate-400 line-through">{money(product.regularPrice)}</span>
            )}
            <span className="ml-auto text-xs font-bold uppercase text-slate-400">{product.fileType}</span>
          </p>
          <Link href={`/products/${product.id}`} className="btn-details">
            View Details
            <span className="arrow-chip"><ArrowRight className="h-4 w-4" /></span>
          </Link>
        </div>
      </div>
      <QuickViewModal product={quickView ? product : null} onClose={() => setQuickView(false)} />
    </motion.article>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-[1.4rem] bg-white shadow-sm">
          <div className="aspect-[16/10] animate-pulse bg-ink/[0.07]" />
          <div className="space-y-3 p-5">
            <div className="h-5 animate-pulse rounded bg-ink/[0.07]" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-ink/[0.07]" />
            <div className="h-11 animate-pulse rounded-full bg-ink/[0.07]" />
          </div>
        </div>
      ))}
    </div>
  );
}
