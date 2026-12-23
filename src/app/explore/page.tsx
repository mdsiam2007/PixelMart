"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, LoaderCircle, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { queryString } from "@/lib/api";
import type { Category, Product } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ProductCard, ProductGridSkeleton } from "@/components/product-card";
import { EmptyState, Field, Input, LoadingState, Select } from "@/components/ui";

const PAGE_SIZE = 12;
const SORT_OPTIONS = [
  { value: "", label: "Recommended" },
  { value: "recent", label: "Newest first" },
  { value: "best_selling", label: "Best selling" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];
const FILE_TYPE_SUGGESTIONS = ["ZIP", "PDF", "Figma", "PNG", "PSD", "AI", "MP4", "DOCX", "EPUB", "Source Code"];

interface Filters {
  search: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  rating: string;
  fileType: string;
  sort: string;
  page: number;
}

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const filters = useMemo<Filters>(
    () => ({
      search: searchParams.get("search") ?? "",
      category: searchParams.get("category") ?? "",
      minPrice: searchParams.get("minPrice") ?? "",
      maxPrice: searchParams.get("maxPrice") ?? "",
      rating: searchParams.get("rating") ?? "",
      fileType: searchParams.get("fileType") ?? "",
      sort: searchParams.get("sort") ?? "",
      page: Math.max(1, Number(searchParams.get("page")) || 1),
    }),
    [searchParams],
  );

  // Local drafts for text/number inputs; applied to the URL automatically
  // (debounced) so filtering is realtime — no Apply button.
  const draftFromUrl = { search: filters.search, minPrice: filters.minPrice, maxPrice: filters.maxPrice, fileType: filters.fileType };
  const [draft, setDraft] = useState(draftFromUrl);
  const [prevUrlDraft, setPrevUrlDraft] = useState(draftFromUrl);
  // Values we pushed to the URL ourselves: when the URL catches up, don't
  // overwrite the draft (that would eat trailing spaces / move the cursor
  // while typing). External URL changes (back button, category links) sync.
  const [lastApplied, setLastApplied] = useState<string | null>(null);
  if (
    prevUrlDraft.search !== draftFromUrl.search ||
    prevUrlDraft.minPrice !== draftFromUrl.minPrice ||
    prevUrlDraft.maxPrice !== draftFromUrl.maxPrice ||
    prevUrlDraft.fileType !== draftFromUrl.fileType
  ) {
    setPrevUrlDraft(draftFromUrl);
    if (JSON.stringify(draftFromUrl) !== lastApplied) {
      setDraft(draftFromUrl);
    }
  }

  const categories = useApi<Category[]>("/categories");
  const productsPath = `/products${queryString({
    search: filters.search,
    category: filters.category,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    rating: filters.rating,
    fileType: filters.fileType,
    sort: filters.sort,
    page: filters.page,
    limit: PAGE_SIZE,
  })}`;
  const products = useApi<Product[]>(productsPath, { keepPreviousData: true });

  const total = products.meta?.total ?? products.data?.length ?? 0;
  const totalPages = Math.max(1, products.meta?.totalPages ?? 1);
  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.minPrice || filters.maxPrice || filters.rating || filters.fileType || filters.sort ||
    draft.search || draft.minPrice || draft.maxPrice || draft.fileType,
  );

  function update(next: Partial<Filters>) {
    const merged: Filters = { ...filters, ...next, page: next.page ?? 1 };
    const qs = queryString({
      search: merged.search,
      category: merged.category,
      minPrice: merged.minPrice,
      maxPrice: merged.maxPrice,
      rating: merged.rating,
      fileType: merged.fileType,
      sort: merged.sort,
      page: merged.page > 1 ? merged.page : undefined,
    });
    router.replace(`/explore${qs}`, { scroll: false });
  }

  // Realtime: typing in search/price/file-type updates the URL (and results)
  // after a short debounce. Selects already apply immediately via update().
  useEffect(() => {
    const next = {
      search: draft.search.trim(),
      minPrice: draft.minPrice.trim(),
      maxPrice: draft.maxPrice.trim(),
      fileType: draft.fileType.trim(),
    };
    if (
      next.search === filters.search &&
      next.minPrice === filters.minPrice &&
      next.maxPrice === filters.maxPrice &&
      next.fileType === filters.fileType
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      setLastApplied(JSON.stringify(next));
      update(next);
    }, 400);
    return () => window.clearTimeout(timer);
    // update() reads the latest filters; re-running on filter change also
    // merges a pending draft with a just-changed select instead of losing it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, filters.search, filters.minPrice, filters.maxPrice, filters.fileType, filters.category, filters.rating, filters.sort]);

  function applyDraft(event: FormEvent<HTMLFormElement>) {
    // Enter key: apply immediately instead of reloading the page.
    event.preventDefault();
    const next = {
      search: draft.search.trim(),
      minPrice: draft.minPrice.trim(),
      maxPrice: draft.maxPrice.trim(),
      fileType: draft.fileType.trim(),
    };
    setLastApplied(JSON.stringify(next));
    update(next);
  }

  function clearFilters() {
    setLastApplied(JSON.stringify({ search: "", minPrice: "", maxPrice: "", fileType: "" }));
    setDraft({ search: "", minPrice: "", maxPrice: "", fileType: "" });
    router.replace("/explore", { scroll: false });
  }

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, Math.min(filters.page - 2, totalPages - 4));
    for (let page = start; page <= Math.min(totalPages, start + 4); page += 1) pages.push(page);
    return pages;
  }, [filters.page, totalPages]);

  return (
    <section className="container-x py-12 sm:py-16">
      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-coral">Marketplace</p>
      <h1 className="mt-1.5 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Explore Products</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
        Search and filter digital products from independent creators. Compare up to three, save favourites to your wishlist, and download instantly after checkout.
      </p>

      <div className="mt-9 grid items-start gap-8 lg:grid-cols-[280px_1fr]">
        {/* Filters */}
        <form onSubmit={applyDraft} className="card space-y-5 p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-base font-extrabold text-ink">
              <SlidersHorizontal className="h-4.5 w-4.5 text-violet" /> Filters
            </h2>
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-xs font-extrabold text-coral hover:underline">
                <RotateCcw className="h-3.5 w-3.5" /> Clear all
              </button>
            )}
          </div>

          <Field label="Search">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={draft.search}
                onChange={(event) => setDraft((value) => ({ ...value, search: event.target.value }))}
                placeholder="Product name or keyword"
                className="!pl-9"
              />
            </div>
          </Field>

          <Field label="Category">
            <Select value={filters.category} onChange={(event) => update({ category: event.target.value })}>
              <option value="">All categories</option>
              {(categories.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Min price">
              <Input
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={draft.minPrice}
                onChange={(event) => setDraft((value) => ({ ...value, minPrice: event.target.value }))}
                placeholder="0"
              />
            </Field>
            <Field label="Max price">
              <Input
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={draft.maxPrice}
                onChange={(event) => setDraft((value) => ({ ...value, maxPrice: event.target.value }))}
                placeholder="Any"
              />
            </Field>
          </div>

          <Field label="Minimum rating">
            <Select value={filters.rating} onChange={(event) => update({ rating: event.target.value })}>
              <option value="">Any rating</option>
              <option value="4.5">4.5 &amp; up</option>
              <option value="4">4.0 &amp; up</option>
              <option value="3">3.0 &amp; up</option>
            </Select>
          </Field>

          <Field label="File type" hint="e.g. ZIP, PDF, Figma">
            <Input
              value={draft.fileType}
              onChange={(event) => setDraft((value) => ({ ...value, fileType: event.target.value }))}
              placeholder="Any file type"
              list="pixelmart-file-types"
            />
            <datalist id="pixelmart-file-types">
              {FILE_TYPE_SUGGESTIONS.map((type) => (
                <option key={type} value={type} />
              ))}
            </datalist>
          </Field>

          <Field label="Sort by">
            <Select value={filters.sort} onChange={(event) => update({ sort: event.target.value })}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value || "default"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>

          {hasActiveFilters && (
            <button type="button" onClick={clearFilters} className="btn-secondary w-full">
              <RotateCcw className="h-4 w-4" /> Clear all filters
            </button>
          )}
        </form>

        {/* Results */}
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-500" aria-live="polite">
              {products.loading && !products.data ? (
                "Loading products…"
              ) : (
                <>
                  <span className="font-extrabold text-ink">{total}</span> {total === 1 ? "product" : "products"} found
                  {filters.search && (
                    <>
                      {" "}
                      for <span className="font-extrabold text-violet">“{filters.search}”</span>
                    </>
                  )}
                  {products.loading && (
                    <LoaderCircle className="ml-2 inline h-4 w-4 animate-spin align-[-2px] text-violet" aria-label="Updating results" />
                  )}
                </>
              )}
            </p>
            {totalPages > 1 && (
              <p className="text-sm font-semibold text-slate-500">
                Page <span className="font-extrabold text-ink">{filters.page}</span> of {totalPages}
              </p>
            )}
          </div>

          {products.loading && !products.data ? (
            <ProductGridSkeleton count={8} />
          ) : products.error ? (
            <EmptyState
              title="We could not load products"
              message={products.error}
              action={
                <button type="button" onClick={() => void products.reload()} className="btn-primary">
                  Try Again
                </button>
              }
            />
          ) : (products.data ?? []).length > 0 ? (
            <>
              <div className={`grid gap-6 transition-opacity duration-200 sm:grid-cols-2 xl:grid-cols-3 ${products.loading ? "pointer-events-none opacity-50" : ""}`} aria-busy={products.loading || undefined}>
                {(products.data ?? []).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Product pages">
                  <button
                    type="button"
                    disabled={filters.page <= 1}
                    onClick={() => update({ page: filters.page - 1 })}
                    className="btn-secondary !px-4 disabled:pointer-events-none disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Previous
                  </button>
                  {pageNumbers.map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => update({ page })}
                      aria-current={page === filters.page ? "page" : undefined}
                      className={
                        page === filters.page
                          ? "btn-primary !px-4"
                          : "grid h-11 w-11 place-items-center rounded-full bg-white text-sm font-extrabold text-ink shadow-sm ring-1 ring-ink/[0.08] transition hover:text-violet hover:ring-violet/40"
                      }
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={filters.page >= totalPages}
                    onClick={() => update({ page: filters.page + 1 })}
                    className="btn-secondary !px-4 disabled:pointer-events-none disabled:opacity-40"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </nav>
              )}
            </>
          ) : (
            <EmptyState
              title="No products match your filters"
              message="Try a different keyword, widen the price range, or clear the filters to see everything creators have published."
              action={
                <button type="button" onClick={clearFilters} className="btn-primary">
                  Clear Filters
                </button>
              }
            />
          )}
        </div>
      </div>
    </section>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<LoadingState label="Loading products…" />}>
      <ExploreContent />
    </Suspense>
  );
}
