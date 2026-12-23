"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  CalendarDays,
  Download,
  FileArchive,
  Heart,
  LoaderCircle,
  Lock,
  Pencil,
  Play,
  Sparkles,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Trash2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { apiData, errorMessage } from "@/lib/api";
import { useSessionUser } from "@/lib/auth-client";
import { dateText, effectivePrice, money } from "@/lib/format";
import type { AnyRecord, Order, Product, Review } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { trackRecentlyViewed } from "@/lib/recently-viewed";
import { useShop } from "@/components/providers";
import { Badge, EmptyState, Field, Skeleton, Stars, Textarea } from "@/components/ui";

const reviewSchema = z.object({
  rating: z.number().int().min(1, "Choose a star rating.").max(5),
  comment: z.string().trim().min(3, "Write at least 3 characters.").max(1000, "Keep your review under 1000 characters."),
});

function ReviewAvatar({ src, name }: { src?: string | null; name: string }) {
  if (src) {
    return (
      <span className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-full bg-violet/10">
        <Image src={src} alt={name} fill sizes="44px" className="object-cover" />
      </span>
    );
  }
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-coral text-sm font-extrabold text-white">
      {initials || "P"}
    </span>
  );
}

/**
 * Layout-matched placeholder for the product details page. It mirrors the
 * real breadcrumb, gallery, info column and reviews grid so the page keeps
 * its final height while data loads instead of jumping from a small spinner.
 */
function ProductDetailsSkeleton() {
  return (
    <section className="container-x py-10 sm:py-14" aria-busy="true" aria-label="Loading product">
      <span className="sr-only" role="status">
        Loading product…
      </span>
      <div aria-hidden>
        {/* Breadcrumb */}
        <div className="mb-7 flex items-center gap-2">
          <Skeleton className="h-4 w-12 rounded-full" />
          <Skeleton className="h-4 w-16 rounded-full" />
          <Skeleton className="h-4 w-24 rounded-full" />
          <Skeleton className="hidden h-4 w-40 rounded-full sm:block" />
        </div>

        <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Gallery + about */}
          <div>
            <Skeleton className="aspect-[16/10] w-full rounded-[1.6rem]" />
            <div className="mt-4 flex flex-wrap gap-3">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="aspect-[16/10] w-24 rounded-xl sm:w-28" />
              ))}
            </div>
            <div className="card mt-8 p-6 sm:p-7">
              <Skeleton className="h-6 w-44 rounded-full" />
              <div className="mt-4 space-y-2.5">
                <Skeleton className="h-3.5 w-full rounded-full" />
                <Skeleton className="h-3.5 w-11/12 rounded-full" />
                <Skeleton className="h-3.5 w-full rounded-full" />
                <Skeleton className="h-3.5 w-3/5 rounded-full" />
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Skeleton className="h-7 w-20 rounded-full" />
                <Skeleton className="h-7 w-24 rounded-full" />
                <Skeleton className="h-7 w-16 rounded-full" />
              </div>
            </div>
          </div>

          {/* Info / actions */}
          <div>
            <Skeleton className="h-9 w-11/12 rounded-xl sm:h-11" />
            <Skeleton className="mt-2.5 h-9 w-2/3 rounded-xl sm:h-11" />
            <div className="mt-4 space-y-2">
              <Skeleton className="h-4 w-full rounded-full" />
              <Skeleton className="h-4 w-4/5 rounded-full" />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2.5">
              <Skeleton className="h-4 w-24 rounded-full" />
              <Skeleton className="h-4 w-20 rounded-full" />
              <Skeleton className="h-4 w-32 rounded-full" />
            </div>

            <div className="card mt-6 flex items-center gap-3.5 p-4">
              <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-40 max-w-full rounded-full" />
                <Skeleton className="h-3.5 w-56 max-w-full rounded-full" />
              </div>
              <Skeleton className="h-5 w-5 shrink-0 rounded-md" />
            </div>

            <div className="card p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-3">
                <Skeleton className="h-10 w-32 rounded-xl" />
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-ink/[0.06] pt-5">
                {[0, 1, 2, 3].map((index) => (
                  <div key={index} className="space-y-2">
                    <Skeleton className="h-3.5 w-20 rounded-full" />
                    <Skeleton className="h-4 w-24 max-w-full rounded-full" />
                  </div>
                ))}
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-[52px] w-full rounded-full" />
                <Skeleton className="h-[52px] w-full rounded-full" />
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-11 w-full rounded-full" />
                <Skeleton className="h-11 w-full rounded-full" />
              </div>
              <div className="mt-5 space-y-2">
                <Skeleton className="h-3 w-full rounded-full" />
                <Skeleton className="h-3 w-3/4 rounded-full" />
              </div>
            </div>
          </div>
        </div>

        {/* Reviews */}
        <div className="mt-16 grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <Skeleton className="h-8 w-64 max-w-full rounded-xl" />
            <div className="mt-6 space-y-4">
              {[0, 1].map((index) => (
                <div key={index} className="card p-5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-36 rounded-full" />
                      <Skeleton className="h-3 w-24 rounded-full" />
                    </div>
                    <Skeleton className="ml-auto h-4 w-16 rounded-full" />
                  </div>
                  <div className="mt-4 space-y-2">
                    <Skeleton className="h-3.5 w-full rounded-full" />
                    <Skeleton className="h-3.5 w-5/6 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-6 sm:p-7">
            <Skeleton className="h-6 w-40 rounded-full" />
            <Skeleton className="mt-5 h-7 w-44 rounded-full" />
            <Skeleton className="mt-5 h-28 w-full rounded-2xl" />
            <Skeleton className="mt-5 h-12 w-full rounded-full" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function ProductDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const { user, isPending } = useSessionUser();
  const { addToCart, compareIds, toggleCompare, wishlistIds, toggleWishlist } = useShop();
  const productState = useApi<Product>(id ? `/products/${encodeURIComponent(id)}` : null);
  const product = productState.data;

  const gallery = useMemo(() => {
    if (!product) return [];
    return Array.from(new Set([product.thumbnailUrl, ...(product.previewImages ?? [])].filter(Boolean)));
  }, [product]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [prevId, setPrevId] = useState(id);
  if (prevId !== id) {
    setPrevId(id);
    setSelectedImage(0);
  }

  const reviews = useMemo(() => product?.reviews ?? [], [product]);
  const ownReview = user ? reviews.find((review) => review.buyerId === user.id) : undefined;

  // Reviews are for verified purchasers: check paid purchases for buyers
  // who have not reviewed yet, so the form can show a locked state upfront.
  const purchasesState = useApi<Order[]>(
    user?.role === "buyer" && product && !ownReview ? "/buyer/purchases?limit=50" : null,
  );
  const hasPurchased = Boolean(
    ownReview ||
      (product &&
        (purchasesState.data ?? []).some(
          (order) =>
            order.paymentStatus === "paid" &&
            (order.items ?? []).some((item) => String(item.productId) === product.id),
        )),
  );
  const checkingPurchase = Boolean(user?.role === "buyer" && product && !ownReview && purchasesState.loading);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const buyPanelRef = useRef<HTMLDivElement>(null);
  const [buyPanelVisible, setBuyPanelVisible] = useState(true);

  // Remember this product for the homepage "Recently Viewed" row.
  useEffect(() => {
    if (product) trackRecentlyViewed(product);
  }, [product]);

  // Mobile sticky buy bar appears only while the main buy panel is off-screen.
  useEffect(() => {
    const node = buyPanelRef.current;
    if (!node || !product) return;
    const observer = new IntersectionObserver(
      ([entry]) => setBuyPanelVisible(entry.isIntersecting),
      { rootMargin: "-80px 0px 0px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [product]);

  const [prevOwnReviewId, setPrevOwnReviewId] = useState<string | undefined>(undefined);
  if (prevOwnReviewId !== ownReview?.id) {
    setPrevOwnReviewId(ownReview?.id);
    if (ownReview) {
      setRating(ownReview.rating);
      setComment(ownReview.comment);
    }
  }

  if (productState.loading) {
    return <ProductDetailsSkeleton />;
  }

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

  const price = effectivePrice(product);
  const hasDiscount = Boolean(product.discountPrice && product.discountPrice > 0 && product.discountPrice < product.regularPrice);
  const discountPercent = hasDiscount ? Math.round((1 - price / product.regularPrice) * 100) : 0;
  const isOwnProduct = Boolean(user && product.sellerId === user.id);
  const inCompare = compareIds.includes(product.id);
  const inWishlist = wishlistIds.includes(product.id);
  const currentImage = gallery[Math.min(selectedImage, Math.max(gallery.length - 1, 0))];

  function requireBuyer(action: "buy" | "cart"): boolean {
    if (isPending) return false;
    if (!user) {
      if (action === "buy") {
        addToCart(product!, true);
        toast.success("Added to cart — log in to complete checkout");
        router.push(`/login?redirect=${encodeURIComponent("/checkout")}`);
      } else {
        router.push(`/login?redirect=${encodeURIComponent(`/products/${product!.id}`)}`);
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
      router.push(`/login?redirect=${encodeURIComponent(`/products/${product!.id}`)}`);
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

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = reviewSchema.safeParse({ rating, comment });
    if (!parsed.success) {
      setReviewError(parsed.error.issues[0]?.message ?? "Please check your review.");
      return;
    }
    setReviewError(null);
    setReviewBusy(true);
    try {
      if (ownReview) {
        await apiData(`/reviews/${encodeURIComponent(ownReview.id)}`, {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        });
        toast.success("Review updated");
      } else {
        await apiData("/reviews", {
          method: "POST",
          body: JSON.stringify({ productId: product!.id, ...parsed.data }),
        });
        toast.success("Thanks for your review");
      }
      await productState.reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setReviewBusy(false);
    }
  }

  async function deleteReview(review: Review) {
    if (!window.confirm("Delete your review for this product?")) return;
    setReviewBusy(true);
    try {
      await apiData(`/reviews/${encodeURIComponent(review.id)}`, { method: "DELETE" });
      toast.success("Review deleted");
      setComment("");
      setRating(5);
      await productState.reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setReviewBusy(false);
    }
  }

  return (
    <section className="container-x py-10 sm:py-14">
      <nav className="mb-7 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-violet">
          Home
        </Link>
        <span aria-hidden>/</span>
        <Link href="/explore" className="hover:text-violet">
          Explore
        </Link>
        {product.categoryName && (
          <>
            <span aria-hidden>/</span>
            <Link href={`/explore?category=${encodeURIComponent(product.categoryId)}`} className="hover:text-violet">
              {product.categoryName}
            </Link>
          </>
        )}
        <span aria-hidden>/</span>
        <span className="max-w-[240px] truncate text-ink sm:max-w-none">{product.name}</span>
      </nav>

      <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        {/* Gallery */}
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[1.6rem] bg-violet/10 shadow-[0_22px_50px_rgba(22,20,43,0.14)] ring-1 ring-ink/[0.06]">
            {currentImage && (
              <Image
                key={currentImage}
                src={currentImage}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 55vw"
                className="object-cover"
              />
            )}
            <span className="absolute left-4 top-4">
              <Badge tone="violet">{product.categoryName || product.fileType}</Badge>
            </span>
            {hasDiscount && (
              <span className="absolute right-4 top-4">
                <Badge tone="coral">Save {discountPercent}%</Badge>
              </span>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {gallery.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setSelectedImage(index)}
                  aria-label={`View preview ${index + 1}`}
                  aria-pressed={index === selectedImage}
                  className={`relative aspect-[16/10] w-24 overflow-hidden rounded-xl ring-2 transition sm:w-28 ${
                    index === selectedImage ? "ring-violet" : "opacity-70 ring-transparent hover:opacity-100"
                  }`}
                >
                  <Image src={image} alt="" fill sizes="112px" className="object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="card mt-8 p-6 sm:p-7">
            <h2 className="text-xl font-extrabold text-ink">About this product</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
              {product.fullDescription || product.shortDescription}
            </p>
            {product.tags && product.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/explore?search=${encodeURIComponent(tag)}`}
                    className="rounded-full bg-cream px-3 py-1.5 text-xs font-bold text-ink/70 ring-1 ring-ink/[0.06] transition hover:text-violet hover:ring-violet/40"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
            {product.updateNotices && product.updateNotices.length > 0 && (
              <div className="mt-6 rounded-2xl bg-violet/[0.06] p-4">
                <h3 className="text-sm font-extrabold text-ink">Creator update notices</h3>
                <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-600">
                  {product.updateNotices.map((notice, index) => (
                    <li key={`${notice.version}-${index}`}>
                      <span className="font-extrabold text-violet">{notice.version}</span> — {notice.message}{" "}
                      <span className="text-xs text-slate-400">({dateText(notice.updatedAt)})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </motion.div>

        {/* Info / actions */}
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.08 }}>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">{product.name}</h1>
          <p className="mt-3 text-base leading-7 text-slate-600">{product.shortDescription}</p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm">
            <Stars rating={product.averageRating} count={product.reviewCount} />
            {typeof product.totalSales === "number" && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                <Download className="h-4 w-4 text-violet" /> {product.totalSales} {product.totalSales === 1 ? "sale" : "sales"}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
              <CalendarDays className="h-4 w-4 text-violet" /> Updated {dateText(product.updatedAt || product.createdAt)}
            </span>
          </div>

          <Link
            href={`/products/${product.id}/landing`}
            className="group mt-6 flex items-center gap-3.5 rounded-[1.4rem] bg-gradient-to-r from-[#241564] via-violet to-coral p-4 text-white shadow-[0_20px_45px_rgba(108,76,241,0.38)] transition hover:-translate-y-0.5 hover:shadow-[0_26px_55px_rgba(108,76,241,0.45)]"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/18 ring-1 ring-white/35 transition group-hover:scale-105">
              <Play className="ml-0.5 h-5 w-5 fill-white" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-base font-extrabold leading-tight">
                Experience Cinematic Landing <Sparkles className="h-4 w-4 shrink-0" />
              </span>
              <span className="mt-0.5 block text-[13px] font-semibold text-white/80">
                Scroll-story showcase made for this product
              </span>
            </span>
            <span className="ml-auto shrink-0 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-ink">View</span>
          </Link>

          <Link
            href={`/sellers/${product.sellerId}`}
            className="card mt-6 flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(22,20,43,0.12)]"
          >
            <ReviewAvatar src={product.sellerProfileImage} name={product.sellerName || "PixelMart Creator"} />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 font-extrabold text-ink">
                <span className="truncate">{product.sellerName || "PixelMart Creator"}</span>
                {product.sellerVerified && <BadgeCheck className="h-4.5 w-4.5 shrink-0 text-violet" aria-label="Verified seller" />}
              </span>
              <span className="text-sm font-semibold text-slate-500">
                {product.sellerVerified ? "Verified seller · " : ""}View store and more products
              </span>
            </span>
            <Store className="ml-auto h-5 w-5 shrink-0 text-violet" />
          </Link>

          <div ref={buyPanelRef} className="card mt-5 p-6">
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-4xl font-extrabold tracking-tight text-ink">{money(price)}</span>
              {hasDiscount && <span className="text-lg font-semibold text-slate-400 line-through">{money(product.regularPrice)}</span>}
              {hasDiscount && <Badge tone="coral">{discountPercent}% off</Badge>}
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-ink/[0.06] pt-5 text-sm">
              <div>
                <dt className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wide text-slate-400">
                  <FileArchive className="h-4 w-4" /> File type
                </dt>
                <dd className="mt-1 font-bold text-ink">{product.fileType || "—"}</dd>
              </div>
              <div>
                <dt className="font-extrabold uppercase tracking-wide text-slate-400">File size</dt>
                <dd className="mt-1 font-bold text-ink">{product.fileSize || "—"}</dd>
              </div>
              <div>
                <dt className="font-extrabold uppercase tracking-wide text-slate-400">Category</dt>
                <dd className="mt-1 font-bold text-ink">{product.categoryName || "—"}</dd>
              </div>
              <div>
                <dt className="font-extrabold uppercase tracking-wide text-slate-400">Delivery</dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 font-bold text-ink">
                  <Zap className="h-4 w-4 text-coral" /> Instant download
                </dd>
              </div>
            </dl>

            {isOwnProduct ? (
              <p className="mt-6 rounded-2xl bg-amber-50 px-4 py-3.5 text-sm font-semibold leading-6 text-amber-800 ring-1 ring-amber-200">
                This is your own product. Buyers see Buy Now and Add to Cart here — manage this listing from your seller dashboard.
              </p>
            ) : (
              <>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <button type="button" onClick={buyNow} disabled={isPending} className="btn-primary w-full !py-3.5 !text-base">
                    <Zap className="h-5 w-5" /> Buy Now
                  </button>
                  <button type="button" onClick={addCart} disabled={isPending} className="btn-secondary w-full !py-3.5 !text-base">
                    <ShoppingCart className="h-5 w-5 text-violet" /> Add to Cart
                  </button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => void toggleWishlistHandler()}
                    disabled={wishlistBusy || isPending}
                    aria-pressed={inWishlist}
                    className={inWishlist ? "btn-secondary w-full !border-coral/50 !bg-coral/10" : "btn-secondary w-full"}
                  >
                    {wishlistBusy ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <Heart className="h-4 w-4 text-coral" fill={inWishlist ? "currentColor" : "none"} />
                    )}
                    {inWishlist ? "Remove from Wishlist" : "Add to Wishlist"}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompare(product.id)}
                    aria-pressed={inCompare}
                    className={inCompare ? "btn-primary w-full" : "btn-secondary w-full"}
                  >
                    <Scale className="h-4 w-4" /> {inCompare ? "In Comparison" : "Add to Compare"}
                  </button>
                </div>
              </>
            )}
            <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet" />
              Secure checkout with Stripe or SSLCommerz. Your download unlocks in your buyer library as soon as payment succeeds.
            </p>
          </div>
        </motion.div>
      </div>

      {/* Reviews */}
      <section className="mt-16 grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Buyer Reviews{" "}
            <span className="text-lg font-bold text-slate-400">
              ({product.reviewCount ?? reviews.length})
            </span>
          </h2>
          {reviews.length > 0 ? (
            <ul className="mt-6 space-y-4">
              {reviews.map((review) => {
                const record = review as AnyRecord;
                const reviewerName = review.reviewerName || review.buyerName || "PixelMart Buyer";
                const reviewerImage = typeof record.reviewerImage === "string" ? record.reviewerImage : null;
                const isOwn = Boolean(user && review.buyerId === user.id);
                return (
                  <li key={review.id} className="card p-5">
                    <div className="flex items-center gap-3">
                      <ReviewAvatar src={reviewerImage} name={reviewerName} />
                      <div className="min-w-0">
                        <p className="truncate font-extrabold text-ink">
                          {reviewerName} {isOwn && <Badge tone="violet">Your review</Badge>}
                        </p>
                        <p className="text-xs font-semibold text-slate-400">{dateText(review.createdAt)}</p>
                      </div>
                      <span className="ml-auto">
                        <Stars rating={review.rating} />
                      </span>
                    </div>
                    <p className="mt-3.5 whitespace-pre-line text-sm leading-6 text-slate-600">{review.comment}</p>
                    {isOwn && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <a href="#write-review" className="btn-secondary !px-4 !py-2 !text-[13px]">
                          <Pencil className="h-3.5 w-3.5" /> Edit Review
                        </a>
                        <button
                          type="button"
                          disabled={reviewBusy}
                          onClick={() => void deleteReview(review)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-4 py-2 text-[13px] font-extrabold text-red-600 ring-1 ring-red-100 transition hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-6">
              <EmptyState
                title="No reviews yet"
                message="Be the first buyer to share how this product worked for your project."
              />
            </div>
          )}
        </div>

        <div id="write-review" className="card scroll-mt-28 p-6 sm:p-7">
          <h3 className="text-xl font-extrabold text-ink">{ownReview ? "Edit your review" : "Write a review"}</h3>
          {isPending ? (
            <p className="mt-3 text-sm font-semibold text-slate-500">Checking your account…</p>
          ) : !user ? (
            <>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Reviews come from verified purchases. Log in with your buyer account after buying this product to share your experience.
              </p>
              <Link href={`/login?redirect=${encodeURIComponent(`/products/${product.id}`)}`} className="btn-primary mt-5">
                Log In to Review
              </Link>
            </>
          ) : user.role !== "buyer" ? (
            <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-slate-500">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>
                Only buyer accounts can review products. {isOwnProduct ? "As the seller, you can read buyer feedback here." : ""}
              </span>
            </p>
          ) : checkingPurchase ? (
            <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Checking your purchase…
            </p>
          ) : (
            <>
              {!hasPurchased && (
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm leading-6 text-amber-800">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-600">
                    <Lock className="h-4.5 w-4.5" />
                  </span>
                  <span>
                    <strong className="block font-extrabold">Review locked</strong>
                    You can write a review after purchasing this product.
                  </span>
                </div>
              )}
              <form onSubmit={submitReview} className={`mt-5 space-y-5 ${!hasPurchased ? "opacity-60" : ""}`} aria-disabled={!hasPurchased || undefined}>
                <Field label="Your rating">
                  <div className="flex gap-1.5" role="radiogroup" aria-label="Star rating">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={rating === value}
                        aria-label={`${value} star${value > 1 ? "s" : ""}`}
                        disabled={!hasPurchased}
                        onClick={() => setRating(value)}
                        className="rounded-full p-1 transition enabled:hover:scale-110 disabled:cursor-not-allowed"
                      >
                        <Star className={`h-7 w-7 ${value <= rating && hasPurchased ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Your review" error={reviewError ?? undefined} hint="Reviews are available after a verified purchase.">
                  <Textarea
                    value={comment}
                    disabled={!hasPurchased}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder={hasPurchased ? "How did this product help your project? Quality, documentation, value for money…" : "Purchase this product to unlock the review form."}
                    maxLength={1000}
                    className="disabled:cursor-not-allowed"
                  />
                </Field>
                {hasPurchased ? (
                  <button type="submit" disabled={reviewBusy} className="btn-primary w-full !py-3">
                    {reviewBusy && <LoaderCircle className="h-4 w-4 animate-spin" />}
                    {ownReview ? "Update Review" : "Submit Review"}
                  </button>
                ) : (
                  <>
                    <button type="submit" disabled className="btn-primary w-full cursor-not-allowed !py-3 opacity-60">
                      <Lock className="h-4 w-4" /> Submit Review
                    </button>
                    <button type="button" onClick={buyNow} className="btn-secondary w-full !py-3">
                      <Zap className="h-4 w-4" /> Buy Now to Review
                    </button>
                  </>
                )}
              </form>
            </>
          )}
        </div>
      </section>
      {/* Mobile sticky buy bar — stacks above the logged-in bottom nav. */}
      {!isOwnProduct && (
        <>
          <div aria-hidden className="h-20 md:hidden" />
          <div
            className={`fixed inset-x-0 z-40 border-t border-ink/[0.08] bg-cream/95 backdrop-blur-xl transition-transform duration-300 md:hidden ${buyPanelVisible ? "translate-y-[120%]" : "translate-y-0"}`}
            style={{
              bottom: user && !isPending ? "calc(4.25rem + env(safe-area-inset-bottom))" : "0",
              paddingBottom: user && !isPending ? "0.75rem" : "calc(0.75rem + env(safe-area-inset-bottom))",
            }}
            aria-hidden={buyPanelVisible}
          >
            <div className="flex items-center gap-3 px-4 pt-3">
              <div className="min-w-0 shrink-0">
                <p className="flex items-baseline gap-1.5">
                  <span className="text-xl font-extrabold text-ink">{money(price)}</span>
                  {hasDiscount && <span className="text-xs font-semibold text-slate-400 line-through">{money(product.regularPrice)}</span>}
                </p>
                <Stars rating={product.averageRating} count={product.reviewCount} />
              </div>
              <button type="button" onClick={addCart} disabled={isPending} tabIndex={buyPanelVisible ? -1 : 0} className="btn-secondary flex-1 !px-3 !py-3 !text-sm">
                <ShoppingCart className="h-4 w-4 text-violet" /> Add to Cart
              </button>
              <button type="button" onClick={buyNow} disabled={isPending} tabIndex={buyPanelVisible ? -1 : 0} className="btn-primary flex-1 !px-3 !py-3 !text-sm">
                <Zap className="h-4 w-4" /> Buy Now
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
