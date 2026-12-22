"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { BadgeCheck, Package, Store } from "lucide-react";
import type { Product } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ProductCard } from "@/components/product-card";
import { Badge, EmptyState, LoadingState, SectionHeading } from "@/components/ui";

interface SellerProfile {
  id?: string;
  name: string;
  profileImage?: string | null;
  image?: string | null;
  bio?: string;
  storeName?: string;
  storeDescription?: string;
  verifiedBadge?: boolean;
  publishedProductCount?: number;
  products?: Product[];
}

export default function SellerProfilePage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const sellerState = useApi<SellerProfile>(id ? `/sellers/${encodeURIComponent(id)}` : null);
  const seller = sellerState.data;

  if (sellerState.loading) {
    return (
      <section className="container-x py-16">
        <LoadingState label="Loading creator store…" />
      </section>
    );
  }

  if (!seller) {
    const notFound = !sellerState.error || /not found/i.test(sellerState.error);
    return (
      <section className="container-x py-16">
        <EmptyState
          title={notFound ? "Creator not found" : "We could not load this store"}
          message={
            notFound
              ? "This seller store may have been removed, or the link may be incorrect."
              : (sellerState.error ?? "Something went wrong. Please try again.")
          }
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/explore" className="btn-primary">
                Explore Products
              </Link>
              {!notFound && (
                <button type="button" onClick={() => void sellerState.reload()} className="btn-secondary">
                  Try Again
                </button>
              )}
            </div>
          }
        />
      </section>
    );
  }

  const products = seller.products ?? [];
  const publishedCount = seller.publishedProductCount ?? products.length;
  const avatar = seller.profileImage ?? seller.image;
  const initials = seller.name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_340px_at_15%_-10%,rgba(108,76,241,0.16),transparent),radial-gradient(600px_320px_at_95%_0%,rgba(255,107,74,0.14),transparent)]" />
        <div className="container-x relative pb-12 pt-14 sm:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="card flex flex-col items-start gap-6 p-7 sm:p-9 md:flex-row md:items-center"
          >
            {avatar ? (
              <span className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-[1.6rem] bg-violet/10 ring-1 ring-ink/[0.06]">
                <Image src={avatar} alt={seller.name} fill sizes="96px" className="object-cover" />
              </span>
            ) : (
              <span className="grid h-24 w-24 shrink-0 place-items-center rounded-[1.6rem] bg-gradient-to-br from-violet to-coral text-3xl font-extrabold text-white">
                {initials || "P"}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="inline-flex items-center gap-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                  {seller.storeName || seller.name}
                  {seller.verifiedBadge && <BadgeCheck className="h-7 w-7 shrink-0 text-violet" aria-label="Verified seller" />}
                </h1>
                {seller.verifiedBadge && <Badge tone="green">Verified Seller</Badge>}
              </div>
              {seller.storeName && <p className="mt-1.5 text-sm font-bold text-slate-500">by {seller.name}</p>}
              {(seller.storeDescription || seller.bio) && (
                <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                  {seller.storeDescription || seller.bio}
                </p>
              )}
              {seller.storeDescription && seller.bio && seller.bio !== seller.storeDescription && (
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{seller.bio}</p>
              )}
              <div className="mt-5 flex flex-wrap gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full bg-cream px-3.5 py-1.5 text-[13px] font-extrabold text-ink ring-1 ring-ink/[0.06]">
                  <Package className="h-4 w-4 text-violet" /> {publishedCount} published {publishedCount === 1 ? "product" : "products"}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-cream px-3.5 py-1.5 text-[13px] font-extrabold text-ink ring-1 ring-ink/[0.06]">
                  <Store className="h-4 w-4 text-coral" /> PixelMart Creator
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="container-x pb-8">
        <SectionHeading
          eyebrow="Creator store"
          title={`Products by ${seller.storeName || seller.name}`}
          message="Approved digital products from this creator, ready for instant download."
          action={
            <Link href="/explore" className="btn-secondary">
              Explore All Products
            </Link>
          }
        />
        {products.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No published products yet"
            message="This creator has not published any approved products yet. Explore the marketplace to discover other creators."
            action={
              <Link href="/explore" className="btn-primary">
                Explore Products
              </Link>
            }
          />
        )}
      </section>
    </>
  );
}
