"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Code2,
  Download,
  FileArchive,
  Flame,
  LayoutTemplate,
  Palette,
  SearchCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Zap,
} from "lucide-react";
import type { AnyRecord, Category, Creator, Product, Review } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { AiRecommendations } from "@/components/ai-recommendations";
import { ExplainerVideo } from "@/components/explainer-video";
import { HomeDiscovery, TrendingSearches } from "@/components/home-discovery";
import { ProductCard, ProductGridSkeleton } from "@/components/product-card";
import { SearchBar } from "@/components/search-bar";
import { Badge, EmptyState, SectionHeading, Skeleton, Stars } from "@/components/ui";

const POPULAR_SEARCHES = ["UI Kit", "Dashboard", "Notion Template", "Icons", "E-book", "Source Code"];

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function Avatar({ src, name, size = "h-12 w-12" }: { src?: string | null; name: string; size?: string }) {
  if (src) {
    return (
      <span className={`relative block shrink-0 overflow-hidden rounded-full bg-violet/10 ${size}`}>
        <Image src={src} alt={name} fill sizes="64px" className="object-cover" />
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
    <span className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-coral text-sm font-extrabold text-white ${size}`}>
      {initials || "P"}
    </span>
  );
}

function ProductSection({
  eyebrow,
  title,
  message,
  products,
  loading,
  error,
  emptyTitle,
  limit = 4,
  onRetry,
}: {
  eyebrow: string;
  title: string;
  message: string;
  products: Product[] | null;
  loading: boolean;
  error: string | null;
  emptyTitle: string;
  limit?: number;
  onRetry?: () => void;
}) {
  const items = (products ?? []).slice(0, limit);
  return (
    <section className="container-x py-10 sm:py-14">
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        message={message}
        action={
          <Link href="/explore" className="btn-secondary">
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
      {loading ? (
        <ProductGridSkeleton count={Math.min(limit, 4)} />
      ) : items.length > 0 ? (
        <div className={`grid gap-6 sm:grid-cols-2 ${limit > 4 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={emptyTitle}
          message={
            error
              ? "We could not reach the PixelMart server just now. Please check back in a moment — new creator products land here as soon as they are approved."
              : "Nothing here yet. Creators are publishing new digital products — explore the marketplace to see what is available."
          }
          action={
            error && onRetry ? (
              <button type="button" onClick={onRetry} className="btn-primary">
                Try Again
              </button>
            ) : (
              <Link href="/explore" className="btn-primary">
                Explore Products
              </Link>
            )
          }
        />
      )}
    </section>
  );
}

function HeroCollage({ products, loading }: { products: Product[] | null; loading: boolean }) {
  const thumbs = (products ?? []).filter((product) => product.thumbnailUrl).slice(0, 4);
  const placeholders = [
    { icon: LayoutTemplate, label: "UI Kits", className: "from-violet to-[#5433d6]" },
    { icon: Palette, label: "Graphics", className: "from-coral to-[#e04e2f]" },
    { icon: Code2, label: "Source Code", className: "from-[#16142b] to-[#332e63]" },
    { icon: BookOpen, label: "E-books", className: "from-[#f2a93b] to-coral" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="relative mx-auto w-full max-w-xl lg:max-w-none"
      aria-hidden={thumbs.length === 0}
    >
      <div className="absolute -left-8 -top-8 h-36 w-36 rounded-full bg-coral/20 blur-2xl" />
      <div className="absolute -bottom-10 -right-6 h-44 w-44 rounded-full bg-violet/25 blur-2xl" />
      <div className="relative grid grid-cols-2 gap-3 sm:gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className={`aspect-[4/3] !rounded-[1.4rem] ${index % 2 === 1 ? "translate-y-6" : ""}`} />
            ))
          : thumbs.length >= 4
            ? thumbs.map((product, index) => (
                <Link
                  key={product.id}
                  href={`/products/${product.id}`}
                  className={`group relative block aspect-[4/3] overflow-hidden rounded-[1.4rem] shadow-[0_20px_45px_rgba(22,20,43,0.18)] ring-1 ring-ink/[0.06] ${index % 2 === 1 ? "translate-y-6" : ""}`}
                >
                  <Image
                    src={product.thumbnailUrl}
                    alt={product.name}
                    fill
                    sizes="(max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-3 bottom-3 truncate rounded-full bg-ink/75 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur">
                    {product.name}
                  </span>
                </Link>
              ))
            : placeholders.map(({ icon: Icon, label, className }, index) => (
                <div
                  key={label}
                  className={`relative flex aspect-[4/3] flex-col items-start justify-end overflow-hidden rounded-[1.4rem] bg-gradient-to-br p-5 text-white shadow-[0_20px_45px_rgba(22,20,43,0.18)] ${className} ${index % 2 === 1 ? "translate-y-6" : ""}`}
                >
                  <span className="absolute right-4 top-4 grid grid-cols-2 gap-1 opacity-70">
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-white" />
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-white/50" />
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-white/50" />
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-white" />
                  </span>
                  <Icon className="h-9 w-9" />
                  <p className="mt-3 text-lg font-extrabold">{label}</p>
                  <p className="text-xs font-semibold text-white/75">From independent creators</p>
                </div>
              ))}
      </div>
      <div className="relative z-10 mx-auto mt-9 flex w-fit max-w-full items-center gap-2.5 rounded-full bg-white py-2 pl-3 pr-5 shadow-[0_16px_38px_rgba(22,20,43,0.16)] ring-1 ring-ink/[0.06]">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-violet/10 text-violet">
          <Download className="h-4 w-4" />
        </span>
        <p className="text-sm font-extrabold text-ink">
          Instant delivery <span className="font-semibold text-slate-500">after checkout</span>
        </p>
      </div>
    </motion.div>
  );
}

export default function HomePage() {
  const featured = useApi<Product[]>("/products/featured");
  const trending = useApi<Product[]>("/products/trending");
  const recent = useApi<Product[]>("/products/recent");
  const categories = useApi<Category[]>("/categories");
  const creators = useApi<Creator[]>("/creators/featured");
  const reviews = useApi<Review[]>("/reviews/featured");

  const categoryItems = categories.data ?? [];
  const creatorItems = (creators.data ?? []).slice(0, 4);
  const reviewItems = (reviews.data ?? []).slice(0, 6);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(720px_380px_at_12%_-5%,rgba(108,76,241,0.14),transparent),radial-gradient(640px_340px_at_95%_0%,rgba(255,107,74,0.13),transparent)]" />
        <div className="container-x relative grid items-center gap-10 pb-12 pt-10 sm:gap-14 sm:pb-16 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-violet shadow-sm ring-1 ring-ink/[0.06]">
              <Sparkles className="h-3.5 w-3.5 text-coral" /> Multi-vendor digital marketplace
            </span>
            <h1 className="mt-6 text-[clamp(2.125rem,9.5vw,2.625rem)] font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Digital products for <span className="text-violet">people</span> who <span className="relative inline-block text-coral">build.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              UI kits, templates, source code, graphics and e-books from independent creators — reviewed for quality, priced fairly, and delivered instantly.
            </p>
            <div className="mt-8 max-w-xl">
              <SearchBar />
            </div>
            <div className="mt-5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Popular</span>
              <div className="chip-row -mx-2.5 gap-2 px-2.5 sm:mx-0 sm:px-0" aria-label="Popular searches">
                {POPULAR_SEARCHES.map((term) => (
                  <Link
                    key={term}
                    href={`/explore?search=${encodeURIComponent(term)}`}
                    className="whitespace-nowrap rounded-full bg-white px-3.5 py-1.5 text-[13px] font-bold text-ink/75 shadow-sm ring-1 ring-ink/[0.06] transition hover:text-violet hover:ring-violet/40"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5 text-[13px] sm:mt-9 sm:gap-x-7 sm:text-sm font-bold text-ink/75">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4.5 w-4.5 text-violet" /> Reviewed products
              </span>
              <span className="inline-flex items-center gap-2">
                <Zap className="h-4.5 w-4.5 text-coral" /> Instant download
              </span>
              <span className="inline-flex items-center gap-2">
                <BadgeCheck className="h-4.5 w-4.5 text-violet" /> Verified creators
              </span>
            </div>
          </motion.div>

          <HeroCollage products={featured.data} loading={featured.loading} />
        </div>
      </section>

      {/* Categories */}
      <section className="container-x pb-1" aria-label="Browse categories">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold text-ink">Browse categories</h2>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-400 sm:hidden" aria-hidden>
            Swipe <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="chip-row -mx-2.5 mt-1.5 gap-2 px-2.5 sm:mx-0 sm:gap-2.5 sm:px-0">
          {categories.loading ? (
            Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-9 w-28 !rounded-full sm:h-10" />)
          ) : categoryItems.length > 0 ? (
            categoryItems.map((category) => (
              <Link
                key={category.id}
                href={`/explore?category=${encodeURIComponent(category.id)}`}
                className="whitespace-nowrap rounded-full border border-ink/[0.08] bg-white px-3.5 py-1.5 text-[13px] font-bold text-ink/80 shadow-sm transition hover:-translate-y-0.5 hover:border-violet/40 hover:text-violet sm:px-4 sm:py-2 sm:text-sm"
              >
                {category.name}
              </Link>
            ))
          ) : (
            <Link href="/explore" className="whitespace-nowrap rounded-full border border-ink/[0.08] bg-white px-3.5 py-1.5 text-[13px] font-bold text-violet shadow-sm sm:px-4 sm:py-2 sm:text-sm">
              Explore all products
            </Link>
          )}
        </div>
      </section>

      <TrendingSearches categories={categoryItems} />

      <HomeDiscovery />

      <ProductSection
        eyebrow="Hand-picked"
        title="Featured Products"
        message="Six standout releases from PixelMart creators, selected for quality and usefulness."
        products={featured.data}
        loading={featured.loading}
        error={featured.error}
        onRetry={() => void featured.reload()}
        emptyTitle="Featured products are on their way"
        limit={6}
      />

      <div className="bg-white/55">
        <ProductSection
          eyebrow="Hot right now"
          title="Trending This Week"
          message="The products builders are buying and downloading the most."
          products={trending.data}
          loading={trending.loading}
          error={trending.error}
        onRetry={() => void trending.reload()}
          emptyTitle="No trending products yet"
          limit={4}
        />
      </div>

      {/* AI */}
      <section id="ai-recommendations" className="container-x scroll-mt-24 py-10 sm:py-14">
        <AiRecommendations />
      </section>

      {/* Featured creators */}
      <section className="container-x py-10 sm:py-14">
        <SectionHeading
          eyebrow="Meet the makers"
          title="Featured Creators"
          message="Independent designers, developers and writers selling their best work on PixelMart."
        />
        {creators.loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-56 !rounded-[1.4rem]" />
            ))}
          </div>
        ) : creatorItems.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {creatorItems.map((creator) => {
              const record = creator as AnyRecord;
              const storeName = asText(record.storeName);
              const bio = asText(record.bio);
              const verified = Boolean(creator.verifiedBadge ?? creator.sellerVerification?.verifiedBadge);
              const count = creator.publishedProductCount ?? creator.productCount;
              return (
                <motion.article
                  key={creator.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.35 }}
                  className="card flex h-full flex-col items-center p-6 text-center transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_rgba(22,20,43,0.12)]"
                >
                  <Avatar src={creator.profileImage ?? creator.image} name={creator.name} size="h-16 w-16" />
                  <h3 className="mt-4 inline-flex items-center gap-1.5 text-lg font-extrabold text-ink">
                    {storeName || creator.name}
                    {verified && <BadgeCheck className="h-5 w-5 text-violet" aria-label="Verified seller" />}
                  </h3>
                  {storeName && <p className="text-sm font-semibold text-slate-500">by {creator.name}</p>}
                  {bio && <p className="mt-2.5 line-clamp-3 text-sm leading-6 text-slate-500">{bio}</p>}
                  <div className="mt-auto w-full pt-5">
                    {typeof count === "number" && (
                      <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                        {count} published {count === 1 ? "product" : "products"}
                      </p>
                    )}
                    <Link href={`/sellers/${creator.id}`} className="btn-details">
                      View Store
                      <span className="arrow-chip">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </Link>
                  </div>
                </motion.article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="Creators are setting up their stores"
            message={
              creators.error
                ? "We could not reach the PixelMart server just now. Featured creators will appear here once the connection is back."
                : "Featured creators will appear here as sellers publish their first approved products."
            }
            action={
              creators.error ? (
                <button type="button" onClick={() => void creators.reload()} className="btn-primary">
                  Try Again
                </button>
              ) : (
                <Link href="/become-seller" className="btn-primary">
                  Become a Seller
                </Link>
              )
            }
          />
        )}
      </section>

      {/* Why choose */}
      <section className="container-x py-10 sm:py-14">
        <SectionHeading
          eyebrow="Why PixelMart"
          title="Built for buyers and creators"
          message="A marketplace that keeps quality high, prices honest and delivery instant — for both sides of every sale."
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: SearchCheck,
              title: "Reviewed before listing",
              text: "Every product passes an admin review before it reaches the marketplace, so what you buy is what was promised.",
            },
            {
              icon: Zap,
              title: "Instant delivery",
              text: "Pay once and download immediately from your library — no waiting on emails or manual file sharing.",
            },
            {
              icon: BadgeCheck,
              title: "Verified creators",
              text: "Sellers can earn a verified badge, and real buyer reviews help you choose with confidence.",
            },
            {
              icon: TrendingUp,
              title: "Fair creator earnings",
              text: "Independent creators keep the majority of every sale and get tools to grow their store.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="card h-full p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet/10 text-violet">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-lg font-extrabold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section className="bg-white/55">
        <div className="container-x py-10 sm:py-14">
          <SectionHeading
            eyebrow="Buyer reviews"
            title="Loved by people who build"
            message="Real ratings and comments from verified PixelMart purchases."
          />
          {reviews.loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-44 !rounded-[1.4rem]" />
              ))}
            </div>
          ) : reviewItems.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {reviewItems.map((review) => {
                const record = review as AnyRecord;
                const reviewerName = review.reviewerName || review.buyerName || "PixelMart Buyer";
                const reviewerImage = asText(record.reviewerImage) || null;
                return (
                  <motion.figure
                    key={review.id}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.35 }}
                    className="card flex h-full flex-col p-6"
                  >
                    <span className="inline-flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star
                          key={index}
                          className={`h-4 w-4 ${index < Math.round(review.rating) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`}
                        />
                      ))}
                    </span>
                    <blockquote className="mt-3.5 line-clamp-4 text-sm leading-6 text-slate-600">“{review.comment}”</blockquote>
                    <figcaption className="mt-auto flex items-center gap-3 pt-5">
                      <Avatar src={reviewerImage} name={reviewerName} size="h-11 w-11" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-ink">{reviewerName}</p>
                        {review.productName &&
                          (review.productId ? (
                            <Link href={`/products/${review.productId}`} className="block truncate text-xs font-semibold text-violet hover:underline">
                              {review.productName}
                            </Link>
                          ) : (
                            <p className="truncate text-xs font-semibold text-slate-500">{review.productName}</p>
                          ))}
                      </div>
                      <span className="ml-auto">
                        <Stars rating={review.rating} />
                      </span>
                    </figcaption>
                  </motion.figure>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Reviews will appear here"
              message={
                reviews.error
                  ? "We could not reach the PixelMart server just now. Buyer reviews will load here once the connection is back."
                  : "Once buyers start reviewing their purchases, their feedback will be featured here."
              }
              action={
                reviews.error ? (
                  <button type="button" onClick={() => void reviews.reload()} className="btn-primary">
                    Try Again
                  </button>
                ) : (
                  <Link href="/explore" className="btn-primary">
                    Explore Products
                  </Link>
                )
              }
            />
          )}
        </div>
      </section>

      <ProductSection
        eyebrow="Fresh drops"
        title="Recently Added"
        message="The newest approved products from PixelMart creators."
        products={recent.data}
        loading={recent.loading}
        error={recent.error}
        onRetry={() => void recent.reload()}
        emptyTitle="No new products yet"
        limit={4}
      />

      {/* How it works */}
      <section className="container-x py-10 sm:py-14">
        <SectionHeading eyebrow="How it works" title="From search to download in minutes" />
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: SearchCheck,
              step: "01",
              title: "Find the right asset",
              text: "Search, filter by category and price, compare up to three products, or ask our AI for picks matched to your project.",
            },
            {
              icon: ShoppingBag,
              step: "02",
              title: "Check out securely",
              text: "Add products to your cart and pay with Stripe or SSLCommerz. Coupons from creators apply right at checkout.",
            },
            {
              icon: FileArchive,
              step: "03",
              title: "Download instantly",
              text: "Your files are ready in your buyer library the moment payment succeeds — with update notices when creators ship new versions.",
            },
          ].map(({ icon: Icon, step, title, text }) => (
            <div key={step} className="card relative h-full overflow-hidden p-7">
              <span className="absolute -right-2 -top-4 text-7xl font-extrabold text-violet/[0.08]">{step}</span>
              <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-coral/10 text-coral">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="relative mt-4 text-lg font-extrabold text-ink">{title}</h3>
              <p className="relative mt-2 text-sm leading-6 text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Explainer video */}
      <section className="container-x pb-10 sm:pb-14">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.5fr] lg:gap-12">
          <div>
            <SectionHeading
              eyebrow="Watch the tour"
              title="See how PixelMart works in 1 minute"
              message="One short animated tour of the whole marketplace — how Buyers become Sellers with Admin approval, how products are reviewed and sold, the cinematic landing page every product gets, and checkout with Stripe or SSLCommerz."
            />
            <ul className="mt-5 space-y-2.5 text-sm font-semibold text-ink">
              {[
                "Buyer, Seller & Admin — who can do what",
                "Upload, review, approve, sell, instant download",
                "Cinematic landing, AI picks & dual payment gateways",
              ].map((line) => (
                <li key={line} className="flex items-center gap-2.5">
                  <BadgeCheck className="h-4.5 w-4.5 shrink-0 text-violet" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <ExplainerVideo />
        </div>
      </section>

      {/* Become seller CTA */}
      <section className="container-x pb-4 pt-2">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet via-[#5a3df0] to-[#16142b] px-6 py-12 text-white shadow-[0_24px_60px_rgba(108,76,241,0.35)] sm:px-12">
          <Flame className="absolute -right-6 -top-6 h-44 w-44 text-white/[0.07]" aria-hidden />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.4fr_auto]">
            <div>
              <Badge tone="coral">
                <Store className="h-3.5 w-3.5" /> For creators
              </Badge>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Sell your digital products on PixelMart</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/75 sm:text-base sm:leading-7">
                Open your store, publish UI kits, templates, code or e-books, and reach buyers who are ready to build. You keep the majority of every sale.
              </p>
            </div>
            <Link
              href="/become-seller"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-extrabold text-ink shadow-xl transition hover:-translate-y-0.5"
            >
              Become a Seller <ArrowRight className="h-4 w-4 text-coral" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
