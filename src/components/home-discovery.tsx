"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Flame, History, Sparkles, Trash2 } from "lucide-react";
import { apiData } from "@/lib/api";
import type { Category, Product } from "@/lib/types";
import {
  clearRecentlyViewed,
  readRecentlyViewed,
  recentToProduct,
  type RecentProduct,
} from "@/lib/recently-viewed";
import { ProductCard } from "./product-card";
import { SectionHeading, Skeleton } from "./ui";

const TRENDING_TERMS = ["UI Kit", "Dashboard", "Template", "E-book", "Icons", "Notion", "Source Code", "Illustration"];

export function TrendingSearches({ categories }: { categories: Category[] }) {
  const terms = useMemo(() => {
    const names = categories.map((category) => category.name).filter(Boolean);
    return Array.from(new Set([...TRENDING_TERMS, ...names])).slice(0, 10);
  }, [categories]);
  return (
    <section className="container-x pb-2 pt-5" aria-label="Trending searches">
      <h2 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-ink">
        <Flame className="h-4 w-4 text-coral" /> Trending searches
      </h2>
      <div className="chip-row -mx-2.5 mt-1.5 gap-2 px-2.5 sm:mx-0 sm:gap-2.5 sm:px-0">
        {terms.map((term) => (
          <Link
            key={term}
            href={`/explore?search=${encodeURIComponent(term)}`}
            className="whitespace-nowrap rounded-full border border-coral/25 bg-coral/[0.07] px-3.5 py-1.5 text-[13px] font-bold text-ink/80 shadow-sm transition hover:-translate-y-0.5 hover:border-coral/50 hover:text-coral sm:px-4 sm:py-2 sm:text-sm"
          >
            {term}
          </Link>
        ))}
      </div>
    </section>
  );
}

interface AiResult {
  summary: string;
  recommendations: Array<{ product: Product; reason: string }>;
}

const AI_CACHE_KEY = "pixelmart-ai-for-you";
const AI_CACHE_MS = 30 * 60 * 1000;

export function HomeDiscovery() {
  const [recent, setRecent] = useState<RecentProduct[]>([]);
  const [aiProducts, setAiProducts] = useState<Product[] | null>(null);
  const [aiLoading, setAiLoading] = useState(true);

  useEffect(() => {
    const items = readRecentlyViewed();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrating browser-only history
    setRecent(items);

    const interests = Array.from(
      new Set(items.flatMap((item) => [item.categoryName, item.fileType]).filter(Boolean)),
    ).slice(0, 3);
    const query = interests.length
      ? `Digital products similar to ${interests.join(", ")} for creators and developers`
      : "Popular digital products for creators and developers";

    try {
      const cached = sessionStorage.getItem(AI_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { query: string; at: number; products: Product[] };
        if (parsed.query === query && Date.now() - parsed.at < AI_CACHE_MS && Array.isArray(parsed.products)) {
          setAiProducts(parsed.products);
          setAiLoading(false);
          return;
        }
      }
    } catch {
      // cache is best-effort
    }

    let cancelled = false;
    apiData<AiResult>("/ai/recommend", {
      method: "POST",
      body: JSON.stringify({ query, limit: 4 }),
    })
      .then((data) => {
        if (cancelled) return;
        const recentIds = new Set(items.map((item) => item.id));
        const products = (Array.isArray(data?.recommendations) ? data.recommendations : [])
          .map((entry) => entry.product)
          .filter((product) => product && !recentIds.has(product.id));
        setAiProducts(products);
        try {
          sessionStorage.setItem(AI_CACHE_KEY, JSON.stringify({ query, at: Date.now(), products }));
        } catch {
          // ignore
        }
      })
      .catch(() => {
        // Hide the AI section gracefully — never show fake products.
        if (!cancelled) setAiProducts([]);
      })
      .finally(() => {
        if (!cancelled) setAiLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      {recent.length > 0 && (
        <section className="container-x py-8 sm:py-12" aria-label="Recently viewed products">
          <SectionHeading
            eyebrow="Pick up where you left off"
            title="Recently Viewed"
            action={
              <button
                type="button"
                onClick={() => {
                  clearRecentlyViewed();
                  setRecent([]);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.08] bg-white px-4 py-2 text-sm font-bold text-slate-500 shadow-sm transition hover:text-coral"
              >
                <Trash2 className="h-4 w-4" /> Clear
              </button>
            }
          />
          <div className="scrollbar-none -mx-2.5 flex snap-x gap-4 overflow-x-auto overscroll-x-contain px-2.5 pb-2 [-webkit-overflow-scrolling:touch] sm:mx-0 sm:gap-5 sm:px-0">
            {recent.map((item) => (
              <div key={item.id} className="w-[260px] shrink-0 snap-start sm:w-[300px]">
                <ProductCard product={recentToProduct(item)} />
              </div>
            ))}
          </div>
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <History className="h-3.5 w-3.5" /> Saved only in your browser.
          </p>
        </section>
      )}

      {(aiLoading || (aiProducts && aiProducts.length > 0)) && (
        <section className="container-x py-8 sm:py-12" aria-label="AI suggestions for you">
          <SectionHeading
            eyebrow="AI Suggestion"
            title="For You"
            message={
              recent.length > 0
                ? "Picked by AI based on what you have been viewing."
                : "Picked by AI from what creators love most right now."
            }
          />
          {aiLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="overflow-hidden rounded-[1.4rem] bg-white shadow-sm">
                  <Skeleton className="aspect-[16/10] !rounded-none" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-5" />
                    <Skeleton className="h-4 w-2/3" />
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-violet">
                      <Sparkles className="h-3.5 w-3.5 animate-pulse" /> AI is picking…
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {aiProducts?.map((product) => (
                <div key={product.id} className="relative">
                  <span className="absolute -top-2.5 left-4 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet to-coral px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-lg">
                    <Sparkles className="h-3 w-3" /> AI pick
                  </span>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}
