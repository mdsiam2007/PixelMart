"use client";

/**
 * Cinematic Scroll Story landing — rendered on its own route
 * (/products/[id]/landing); the product details page stays unchanged
 * apart from a button linking here.
 * Every chapter auto-fills from the product's real data: name, thumbnail,
 * previews, price, rating, sales, tags, file info and reviews. Nothing
 * here invents specs; chapters shrink gracefully when data is missing
 * (no previews -> cover only, no reviews -> rating summary state).
 *
 * Chapters (Aura One board): 01 Reveal (dark spotlight) -> 02 Gallery
 * (dark) -> 03 What's Inside (cream) -> 04 Reviews (cream) -> 05 Final
 * Buy (violet-coral gradient). Light mode is the board look (dark -> cream -> gradient); dark mode
 * turns the cream chapters into dark ink surfaces and deepens the
 * gradient. Theme comes from the shared pixelmart-theme preference.
 */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Download,
  FileArchive,
  FolderOpen,
  Heart,
  Layers,
  RefreshCw,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  Zap,
} from "lucide-react";
import { effectivePrice, money } from "@/lib/format";
import type { Product, Review } from "@/lib/types";

interface ProductLandingProps {
  product: Product;
  reviews: Review[];
  isOwnProduct: boolean;
  inWishlist: boolean;
  inCompare: boolean;
  wishlistBusy: boolean;
  sessionPending: boolean;
  onBuy: () => void;
  onAddCart: () => void;
  onToggleWishlist: () => void;
  onToggleCompare: () => void;
}

const CHAPTERS = ["Reveal", "Gallery", "What's Inside", "Reviews", "Buy"] as const;

function ChapterHead({ index, label, tone }: { index: number; label: string; tone: "dark" | "light" }) {
  const muted = tone === "dark" ? "text-white/50" : "text-ink/45";
  return (
    <div className="mb-8 sm:mb-10" aria-hidden>
      <div className={`flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.22em] ${muted}`}>
        <span>
          {String(index + 1).padStart(2, "0")} — {label}
        </span>
        <span>
          {String(index + 1).padStart(2, "0")} / 05
        </span>
      </div>
      <div className={`mt-3 h-px w-full ${tone === "dark" ? "bg-white/12" : "bg-ink/10"}`}>
        <motion.div
          className="h-px bg-gradient-to-r from-violet to-coral"
          initial={{ width: 0 }}
          whileInView={{ width: `${((index + 1) / 5) * 100}%` }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

/** Product name with the last word in serif italic, board-style. */
function CinematicTitle({ name, className }: { name: string; className?: string }) {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return <span className={className}>{name}</span>;
  return (
    <span className={className}>
      {words.slice(0, -1).join(" ")}{" "}
      <em className="font-serif font-medium italic tracking-normal">{words[words.length - 1]}</em>
    </span>
  );
}

function StarsRow({ rating, className = "h-4 w-4" }: { rating: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`${className} ${i < Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-ink/25 dark:text-white/30"}`} />
      ))}
    </span>
  );
}

export function ProductLanding({
  product,
  reviews,
  isOwnProduct,
  inWishlist,
  inCompare,
  wishlistBusy,
  sessionPending,
  onBuy,
  onAddCart,
  onToggleWishlist,
  onToggleCompare,
}: ProductLandingProps) {
  const reduceMotion = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [inLanding, setInLanding] = useState(true);

  const price = effectivePrice(product);
  const hasDiscount = Boolean(product.discountPrice && product.discountPrice > 0 && product.discountPrice < product.regularPrice);
  const discountPercent = hasDiscount ? Math.round((1 - price / product.regularPrice) * 100) : 0;
  const rating = product.averageRating ?? 0;
  const reviewCount = product.reviewCount ?? reviews.length;
  const sales = product.totalSales ?? 0;
  const gallery = Array.from(new Set([product.thumbnailUrl, ...(product.previewImages ?? [])].filter(Boolean)));
  const topReview = reviews.length
    ? [...reviews].sort((a, b) => b.rating - a.rating || b.comment.length - a.comment.length)[0]
    : null;
  const otherReviews = reviews.filter((r) => r.id !== topReview?.id).slice(0, 3);

  // Subtle parallax on the reveal artwork.
  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ["start start", "end start"] });
  const artY = useTransform(scrollYProgress, [0, 0.25], [0, reduceMotion ? 0 : 56]);
  const glowY = useTransform(scrollYProgress, [0, 0.25], [0, reduceMotion ? 0 : -36]);

  // Chapter indicator: track which chapter is centred, hide after landing.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const sections = CHAPTERS.map((_, i) => wrap.querySelector(`[data-chapter="${i}"]`)).filter(Boolean) as Element[];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.chapter));
        });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    const wrapIo = new IntersectionObserver(([e]) => setInLanding(e.isIntersecting), { rootMargin: "-72px 0px 0px 0px" });
    wrapIo.observe(wrap);
    return () => {
      io.disconnect();
      wrapIo.disconnect();
    };
  }, []);

  const scrollToChapter = (i: number) => {
    wrapRef.current
      ?.querySelector(`[data-chapter="${i}"]`)
      ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  const fadeUp = {
    initial: { opacity: 0, y: reduceMotion ? 0 : 28 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-80px" },
    transition: { duration: 0.55, ease: "easeOut" as const },
  };

  const insideItems = [
    product.fileType && { icon: FileArchive, title: product.fileType, text: product.fileSize ? `Download size ${product.fileSize}` : "Digital download" },
    product.categoryName && { icon: FolderOpen, title: product.categoryName, text: "Marketplace category" },
    ...(product.tags ?? []).slice(0, 3).map((tag) => ({ icon: Tag, title: tag, text: "Included tag" })),
    { icon: Download, title: "Instant delivery", text: "Files unlock right after checkout" },
    { icon: ShieldCheck, title: "Secure download", text: "Private file, revealed only after payment" },
    product.sellerVerified
      ? { icon: BadgeCheck, title: "Verified creator", text: product.sellerName ? `by ${product.sellerName}` : "Seller identity checked" }
      : product.sellerName && { icon: BadgeCheck, title: product.sellerName, text: "Independent creator" },
    (product.updateNotices?.length ?? 0) > 0 && {
      icon: RefreshCw,
      title: `${product.updateNotices!.length} update${product.updateNotices!.length > 1 ? "s" : ""} shipped`,
      text: "Buyers get update notices",
    },
    gallery.length > 1 && { icon: Layers, title: `${gallery.length} preview images`, text: "See it before you buy" },
  ].filter(Boolean) as Array<{ icon: typeof Tag; title: string; text: string }>;

  const buyButtons = (variant: "dark" | "gradient") => (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={onBuy}
        disabled={sessionPending}
        className={
          variant === "dark"
            ? "inline-flex items-center gap-2 rounded-full bg-[#ffffff] px-6 py-3.5 text-sm font-extrabold text-[#16142b] shadow-[0_18px_40px_rgba(255,255,255,0.18)] transition hover:-translate-y-0.5 disabled:opacity-60"
            : "inline-flex items-center gap-2 rounded-full bg-[#ffffff] px-6 py-3.5 text-sm font-extrabold text-[#16142b] shadow-[0_18px_40px_rgba(22,20,43,0.35)] transition hover:-translate-y-0.5 disabled:opacity-60"
        }
      >
        <Zap className="h-4 w-4 text-coral" /> Buy Now — {money(price)}
      </button>
      <button
        type="button"
        onClick={onAddCart}
        disabled={sessionPending}
        className="inline-flex items-center gap-2 rounded-full border border-white/35 px-6 py-3.5 text-sm font-extrabold text-white backdrop-blur transition hover:-translate-y-0.5 hover:border-white/70 disabled:opacity-60"
      >
        <ShoppingCart className="h-4 w-4" /> Add to Cart
      </button>
    </div>
  );

  return (
    <div ref={wrapRef} className="relative" aria-label={`${product.name} showcase`}>
      {/* Side chapter indicator (desktop, only while inside the landing) */}
      <nav
        aria-label="Showcase chapters"
        className={`fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 transition-opacity duration-300 lg:flex ${
          inLanding ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {CHAPTERS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => scrollToChapter(i)}
            aria-current={active === i ? "true" : undefined}
            className="group flex items-center gap-2.5"
          >
            <span
              className={`text-[10px] font-extrabold uppercase tracking-[0.18em] transition ${
                active === i ? "text-coral opacity-100" : "text-slate-400 opacity-0 group-hover:opacity-100"
              }`}
            >
              {label}
            </span>
            <span
              className={`block rounded-full transition-all ${
                active === i ? "h-7 w-1.5 bg-gradient-to-b from-violet to-coral" : "h-1.5 w-1.5 bg-slate-400/60 group-hover:bg-slate-400"
              }`}
            />
          </button>
        ))}
      </nav>

      {/* 01 — Reveal */}
      <section data-chapter="0" className="relative overflow-hidden bg-[#0b0a14] text-white">
        <motion.div style={{ y: glowY }} className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute left-1/2 top-[-20%] h-[34rem] w-[54rem] -translate-x-1/2 rounded-full bg-violet/25 blur-[120px]" />
          <div className="absolute bottom-[-30%] right-[-10%] h-[26rem] w-[26rem] rounded-full bg-coral/20 blur-[110px]" />
          <div className="absolute left-[55%] top-0 h-full w-px bg-gradient-to-b from-white/25 via-white/5 to-transparent" />
        </motion.div>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-16 select-none whitespace-nowrap text-center text-[19vw] font-extrabold uppercase leading-none tracking-tight text-transparent lg:text-[13rem]"
          style={{ WebkitTextStroke: "1px rgba(255,255,255,0.09)" }}
        >
          {(product.categoryName || "PixelMart").replace(/\s+/g, "")}
        </span>
        <div className="container-x relative pb-16 pt-10 sm:pt-14 lg:flex lg:min-h-[calc(100svh-72px)] lg:flex-col lg:justify-center lg:pb-20">
          <ChapterHead index={0} label="Product Reveal" tone="dark" />
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <motion.div {...fadeUp} className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-white/55">PixelMart presents</p>
              <h1 className="mt-4 text-[clamp(2.4rem,9vw,4.6rem)] font-extrabold leading-[1.02] tracking-tight">
                <CinematicTitle name={product.name} />
              </h1>
              {product.shortDescription && (
                <p className="mt-5 max-w-xl text-base leading-7 text-white/70 sm:text-lg sm:leading-8">{product.shortDescription}</p>
              )}
              <div className="mt-6 flex flex-wrap items-center gap-2 text-[13px] font-bold">
                <span className="rounded-full bg-[#ffffff] px-3.5 py-1.5 text-[#16142b]">
                  {money(price)}
                  {hasDiscount && <span className="ml-2 font-semibold text-slate-400 line-through">{money(product.regularPrice)}</span>}
                  {hasDiscount && <span className="ml-2 text-coral">−{discountPercent}%</span>}
                </span>
                {rating > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-white/85">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {rating.toFixed(1)} ({reviewCount})
                  </span>
                )}
                {sales > 0 && <span className="rounded-full border border-white/20 px-3.5 py-1.5 text-white/85">{sales} sold</span>}
                {product.fileType && <span className="rounded-full border border-white/20 px-3.5 py-1.5 text-white/85">{product.fileType}</span>}
              </div>
              <div className="mt-8">
                {isOwnProduct ? (
                  <p className="max-w-md rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white/75">
                    This is your own product — buyers see Buy Now and Add to Cart here.
                  </p>
                ) : (
                  buyButtons("dark")
                )}
              </div>
              {product.sellerName && (
                <p className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-white/60">
                  by{" "}
                  <Link href={`/sellers/${product.sellerId}`} className="font-extrabold text-white hover:underline">
                    {product.sellerName}
                  </Link>
                  {product.sellerVerified && <BadgeCheck className="h-4 w-4 text-violet" aria-label="Verified seller" />}
                </p>
              )}
            </motion.div>
            <motion.div style={{ y: artY }} className="relative mx-auto w-full max-w-xl lg:max-w-none">
              <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-violet/40 via-transparent to-coral/35 blur-2xl" aria-hidden />
              <motion.div
                initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.94, rotate: reduceMotion ? 0 : 1.5 }}
                whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                className="relative aspect-[4/3] overflow-hidden rounded-[1.8rem] shadow-[0_40px_90px_rgba(0,0,0,0.55)] ring-1 ring-white/15"
              >
                {product.thumbnailUrl ? (
                  <Image src={product.thumbnailUrl} alt={product.name} fill sizes="(max-width:1024px) 92vw, 46vw" className="object-cover" priority />
                ) : (
                  <div className="grid h-full place-items-center bg-gradient-to-br from-violet to-coral">
                    <Sparkles className="h-14 w-14 text-white/80" />
                  </div>
                )}
                <span className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent" aria-hidden />
                {product.categoryName && (
                  <span className="absolute bottom-4 left-4 rounded-full bg-black/55 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white backdrop-blur">
                    {product.categoryName}
                  </span>
                )}
              </motion.div>
            </motion.div>
          </div>
          <button
            type="button"
            onClick={() => scrollToChapter(1)}
            className="mx-auto mt-12 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.22em] text-white/50 transition hover:text-white"
          >
            Scroll to explore
            <motion.span animate={reduceMotion ? undefined : { y: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}>
              <ArrowDown className="h-4 w-4" />
            </motion.span>
          </button>
        </div>
      </section>

      {/* 02 — Gallery */}
      <section data-chapter="1" className="relative overflow-hidden bg-[#100e1d] text-white">
        <div className="pointer-events-none absolute right-[-15%] top-[-20%] h-[24rem] w-[24rem] rounded-full bg-violet/20 blur-[110px]" aria-hidden />
        <div className="container-x relative py-14 sm:py-20">
          <ChapterHead index={1} label="Preview Gallery" tone="dark" />
          <motion.div {...fadeUp} className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <h2 className="text-[clamp(2rem,7vw,3.4rem)] font-extrabold leading-[1.05] tracking-tight">
                See it <em className="font-serif font-medium italic">from every angle.</em>
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-6 text-white/60 sm:text-base">
                {gallery.length > 1
                  ? `${gallery.length} preview images from the creator — swipe through before you decide.`
                  : "The creator's cover preview for this product."}
              </p>
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-2">
                {[
                  { icon: ArrowLeft, label: "Previous previews", dir: -1 },
                  { icon: ArrowRight, label: "Next previews", dir: 1 },
                ].map(({ icon: Icon, label, dir }) => (
                  <button
                    key={label}
                    type="button"
                    aria-label={label}
                    onClick={() => galleryRef.current?.scrollBy({ left: dir * 440, behavior: reduceMotion ? "auto" : "smooth" })}
                    className="grid h-11 w-11 place-items-center rounded-full border border-white/25 text-white transition hover:border-white/70"
                  >
                    <Icon className="h-5 w-5" />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
          <div
            ref={galleryRef}
            className="scrollbar-none -mx-2.5 mt-9 flex snap-x gap-4 overflow-x-auto overscroll-x-contain px-2.5 pb-2 [-webkit-overflow-scrolling:touch] sm:mx-0 sm:gap-5 sm:px-0"
          >
            {gallery.map((src, i) => (
              <motion.figure
                key={src + i}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.5, delay: Math.min(i, 4) * 0.08 }}
                className="w-[80vw] max-w-[440px] shrink-0 snap-start sm:w-[440px]"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] ring-1 ring-white/12">
                  <Image src={src} alt={`${product.name} preview ${i + 1}`} fill sizes="(max-width:640px) 80vw, 440px" className="object-cover" />
                </div>
                <figcaption className="mt-3 flex items-baseline gap-3 text-sm">
                  <span className="font-extrabold text-coral">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-bold text-white/85">{i === 0 ? "Cover" : `Preview ${i}`}</span>
                  <span className="text-white/40">
                    {i + 1} / {gallery.length}
                  </span>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      {/* 03 — What's Inside */}
      <section data-chapter="2" className="bg-[#faf7f1] text-ink transition-colors duration-500 dark:bg-[#141126]">
        <div className="container-x py-14 sm:py-20">
          <ChapterHead index={2} label="What's Inside" tone="light" />
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <motion.div {...fadeUp}>
              <h2 className="text-[clamp(2rem,7vw,3.4rem)] font-extrabold leading-[1.05] tracking-tight">
                What&apos;s <em className="font-serif font-medium italic">inside.</em>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-7 text-slate-600 sm:text-base">
                {product.fullDescription
                  ? product.fullDescription.slice(0, 320) + (product.fullDescription.length > 320 ? "…" : "")
                  : product.shortDescription || "Everything listed here comes straight from the creator's product page below."}
              </p>
              <button
                type="button"
                onClick={() => scrollToChapter(4)}
                className="mt-7 inline-flex items-center gap-2 rounded-full border border-ink/15 px-5 py-2.5 text-sm font-extrabold transition hover:border-violet hover:text-violet"
              >
                Skip to buy <ArrowRight className="h-4 w-4" />
              </button>
            </motion.div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
              {insideItems.slice(0, 9).map(({ icon: Icon, title, text }, i) => (
                <motion.div
                  key={title + i}
                  initial={{ opacity: 0, y: reduceMotion ? 0 : 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.45, delay: (i % 3) * 0.08 }}
                >
                  <Icon className="h-7 w-7 text-violet" strokeWidth={1.7} />
                  <p className="mt-3 text-sm font-extrabold leading-snug">{title}</p>
                  <p className="mt-1 text-[13px] leading-5 text-slate-500">{text}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 04 — Reviews */}
      <section data-chapter="3" className="bg-[#f3eee3] text-ink transition-colors duration-500 dark:bg-[#100e1d]">
        <div className="container-x py-14 sm:py-20">
          <ChapterHead index={3} label="Reviews" tone="light" />
          <motion.div {...fadeUp}>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-ink/45">Loved by buyers</p>
            {topReview ? (
              <>
                <blockquote className="mt-5 max-w-3xl text-[clamp(1.6rem,5.5vw,2.7rem)] font-semibold leading-[1.25] tracking-tight">
                  <span className="font-serif text-coral">“</span>
                  {topReview.comment}
                  <span className="font-serif text-coral">”</span>
                </blockquote>
                <p className="mt-5 flex flex-wrap items-center gap-3 text-sm font-bold text-slate-600">
                  {topReview.reviewerName || topReview.buyerName || "Verified buyer"}
                  <StarsRow rating={topReview.rating} />
                  <span className="font-semibold text-slate-400">Verified purchase</span>
                </p>
              </>
            ) : (
              <>
                <h2 className="mt-5 max-w-3xl text-[clamp(1.8rem,6vw,3rem)] font-extrabold leading-[1.12] tracking-tight">
                  No reviews <em className="font-serif font-medium italic">yet.</em>
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
                  Be the first verified buyer to review {product.name}. Reviews on PixelMart come only from real purchases — never from the seller.
                </p>
              </>
            )}
          </motion.div>
          {otherReviews.length > 0 && (
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {otherReviews.map((review, i) => (
                <motion.figure
                  key={review.id}
                  initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.45, delay: i * 0.08 }}
                  className="rounded-[1.4rem] bg-white p-5 shadow-[0_14px_36px_rgba(22,20,43,0.07)] ring-1 ring-ink/[0.05]"
                >
                  <StarsRow rating={review.rating} className="h-3.5 w-3.5" />
                  <blockquote className="mt-3 line-clamp-4 text-sm leading-6 text-slate-600">“{review.comment}”</blockquote>
                  <figcaption className="mt-4 text-sm font-extrabold">{review.reviewerName || review.buyerName || "Verified buyer"}</figcaption>
                </motion.figure>
              ))}
            </div>
          )}
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-ink/10 pt-6 text-sm font-bold text-slate-600">
            <span>
              <span className="text-xl font-extrabold text-ink">{rating > 0 ? rating.toFixed(1) : "—"}</span> / 5 average
            </span>
            <span>
              <span className="text-xl font-extrabold text-ink">{reviewCount}</span> verified review{reviewCount === 1 ? "" : "s"}
            </span>
            {sales > 0 && (
              <span>
                <span className="text-xl font-extrabold text-ink">{sales}</span> sold on PixelMart
              </span>
            )}
          </div>
        </div>
      </section>

      {/* 05 — Final Buy */}
      <section data-chapter="4" className="relative overflow-hidden text-white">
        <div className="absolute inset-0 bg-gradient-to-br from-[#2a1a7a] via-violet to-coral dark:from-[#150a42] dark:via-[#4526b8] dark:to-[#c74327]" aria-hidden />
        <div className="pointer-events-none absolute right-[-10%] top-[-30%] h-[28rem] w-[28rem] rounded-full bg-white/20 blur-[110px]" aria-hidden />
        <div className="container-x relative py-14 sm:py-20">
          <ChapterHead index={4} label="Final Buy" tone="dark" />
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <motion.div {...fadeUp} className="min-w-0">
              <h2 className="text-[clamp(2.1rem,8vw,3.8rem)] font-extrabold leading-[1.05] tracking-tight">
                Ready when <em className="font-serif font-medium italic">you are.</em>
              </h2>
              <p className="mt-4 text-lg font-bold text-white/90">
                {product.name} — {money(price)}
                {hasDiscount && <span className="ml-2.5 font-semibold text-white/60 line-through">{money(product.regularPrice)}</span>}
                {hasDiscount && <span className="ml-2.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-extrabold">Save {discountPercent}%</span>}
              </p>
              <div className="mt-7">
                {isOwnProduct ? (
                  <p className="max-w-md rounded-2xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white/85">
                    This is your own product — buyers complete their purchase from here.
                  </p>
                ) : (
                  <div className="grid max-w-xl grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
                    <button
                      type="button"
                      onClick={onBuy}
                      disabled={sessionPending}
                      className="group col-span-2 inline-flex min-h-[60px] items-center justify-between gap-3 rounded-full bg-[#ffffff] py-2 pl-7 pr-2 text-base font-extrabold text-[#16142b] shadow-[0_24px_55px_rgba(22,20,43,0.42)] ring-1 ring-white/70 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_30px_65px_rgba(22,20,43,0.5)] active:translate-y-0 active:scale-[0.99] disabled:opacity-60 sm:min-w-[270px]"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Zap className="h-5 w-5 fill-coral text-coral" />
                        Buy Now
                        <span className="text-[#16142b]/45">—</span>
                        {money(price)}
                      </span>
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-coral text-white shadow-lg transition duration-300 group-hover:translate-x-0.5">
                        <ArrowRight className="h-5 w-5" />
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={onAddCart}
                      disabled={sessionPending}
                      className="col-span-2 inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-full border border-white/45 bg-white/[0.14] px-7 text-[15px] font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_38px_rgba(22,20,43,0.25)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-white/80 hover:bg-white/25 active:translate-y-0 active:scale-[0.99] disabled:opacity-60 sm:col-span-1"
                    >
                      <ShoppingCart className="h-5 w-5" /> Add to Cart
                    </button>
                    <button
                      type="button"
                      onClick={onToggleWishlist}
                      disabled={wishlistBusy}
                      aria-pressed={inWishlist}
                      className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border px-5 text-sm font-extrabold backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] disabled:opacity-60 ${inWishlist ? "border-white bg-[#ffffff] text-[#16142b] shadow-[0_16px_38px_rgba(22,20,43,0.3)]" : "border-white/40 bg-white/10 text-white hover:border-white/75 hover:bg-white/20"}`}
                    >
                      <Heart className={`h-[18px] w-[18px] ${inWishlist ? "fill-coral text-coral" : ""}`} />
                      {inWishlist ? "Saved" : "Wishlist"}
                    </button>
                    <button
                      type="button"
                      onClick={onToggleCompare}
                      aria-pressed={inCompare}
                      className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border px-5 text-sm font-extrabold backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] ${inCompare ? "border-white bg-[#ffffff] text-[#16142b] shadow-[0_16px_38px_rgba(22,20,43,0.3)]" : "border-white/40 bg-white/10 text-white hover:border-white/75 hover:bg-white/20"}`}
                    >
                      <Scale className="h-[18px] w-[18px]" />
                      {inCompare ? "Comparing" : "Compare"}
                    </button>
                  </div>
                )}
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] font-bold text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <Download className="h-4 w-4" /> Instant delivery
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" /> Secure checkout
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4" /> Reviewed before listing
                </span>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: reduceMotion ? 0 : 36, rotate: reduceMotion ? 0 : -1.5 }}
              whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.65, ease: "easeOut" }}
              className="relative mx-auto w-full max-w-xl lg:max-w-none"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-[1.8rem] shadow-[0_40px_90px_rgba(22,20,43,0.45)] ring-1 ring-white/25">
                {product.thumbnailUrl ? (
                  <Image src={product.thumbnailUrl} alt={product.name} fill sizes="(max-width:1024px) 92vw, 46vw" className="object-cover" />
                ) : (
                  <div className="grid h-full place-items-center bg-ink/30">
                    <Sparkles className="h-14 w-14 text-white/80" />
                  </div>
                )}
              </div>
              {rating > 0 && (
                <span className="absolute -bottom-4 left-5 inline-flex items-center gap-2 rounded-full bg-[#ffffff] px-4 py-2 text-sm font-extrabold text-[#16142b] shadow-xl">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {rating.toFixed(1)}
                  <span className="font-semibold text-slate-400">({reviewCount} reviews)</span>
                </span>
              )}
            </motion.div>
          </div>
          <p className="mt-14 text-center">
            <Link
              href={`/products/${product.id}`}
              className="text-xs font-extrabold uppercase tracking-[0.22em] text-white/70 underline-offset-4 transition hover:text-white hover:underline"
            >
              Back to full details, reviews and related products
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
