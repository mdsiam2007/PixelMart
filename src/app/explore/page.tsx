"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, ChevronLeft, ChevronRight, LoaderCircle, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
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
  // Mobile filter panel starts collapsed so products own the first screen;
  // desktop sidebar is always visible (separate markup below).
  const [filtersOpen, setFiltersOpen] = useState(false);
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

  // Active-filter chips (mobile): applied state stays visible while the
  // panel is collapsed, and each chip can remove its own filter.
  const categoryName = (categories.data ?? []).find((category) => category.id === filters.category)?.name;
  const sortLabel = SORT_OPTIONS.find((option) => option.value === filters.sort)?.label;
  const activeChips: { key: string; label: string; remove: () => void }[] = [];
  if (filters.category) {
    activeChips.push({ key: "category", label: categoryName ?? "Category", remove: () => update({ category: "" }) });
  }
  if (draft.minPrice.trim()) {
    activeChips.push({
      key: "minPrice",
      label: `Min $${draft.minPrice.trim()}`,
      remove: () => setDraft((value) => ({ ...value, minPrice: "" })),
    });
  }
  if (draft.maxPrice.trim()) {
    activeChips.push({
      key: "maxPrice",
      label: `Max $${draft.maxPrice.trim()}`,
      remove: () => setDraft((value) => ({ ...value, maxPrice: "" })),
    });
  }
  if (filters.rating) {
    activeChips.push({ key: "rating", label: `${filters.rating}★ & up`, remove: () => update({ rating: "" }) });
  }
  if (draft.fileType.trim()) {
    activeChips.push({
      key: "fileType",
      label: draft.fileType.trim(),
      remove: () => setDraft((value) => ({ ...value, fileType: "" })),
    });
  }
  // Badge counts filter fields only (search and sort live outside the panel
  // / are shown as a chip), matching what the Filters button controls.
  const activeFilterCount = activeChips.length;
  if (filters.sort) {
    activeChips.push({ key: "sort", label: sortLabel ?? "Sorted", remove: () => update({ sort: "" }) });
  }

  function searchInput(ariaLabel: string) {
    return (
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={draft.search}
          onChange={(event) => setDraft((value) => ({ ...value, search: event.target.value }))}
          placeholder="Search products…"
          aria-label={ariaLabel}
          className="!pl-9"
        />
      </div>
    );
  }

  // Shared filter fields. Rendered twice (mobile collapsible panel +
  // desktop sidebar) with visibility toggled by breakpoint; both copies are
  // controlled by the same state, the hidden copy is display:none.
  function filterFields(prefix: string, includeSearch: boolean) {
    return (
      <div className="space-y-5">
        {includeSearch && <Field label="Search">{searchInput("Search products")}</Field>}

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
            list={`${prefix}-file-types`}
          />
          <datalist id={`${prefix}-file-types`}>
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
      </div>
    );
  }

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, Math.min(filters.page - 2, totalPages - 4));
    for (let page = start; page <= Math.min(totalPages, start + 4); page += 1) pages.push(page);
    return pages;
  }, [filters.page, totalPages]);

  return (
    <section className="container-x py-7 sm:py-12 lg:py-16">
      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-coral">Marketplace</p>
      <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">Explore Products</h1>
      <p className="mt-3 hidden max-w-2xl text-sm leading-6 text-slate-500 sm:block sm:text-base">
        Search and filter digital products from independent creators. Compare up to three, save favourites to your wishlist, and download instantly after checkout.
      </p>

      <div className="mt-5 grid items-start gap-5 sm:mt-9 lg:grid-cols-[280px_1fr] lg:gap-8">
        {/* Filters: compact sticky toolbar + collapsed panel on mobile,
            always-visible sidebar on desktop. */}
        <form
          onSubmit={applyDraft}
          className="card sticky top-[80px] z-30 p-3.5 sm:p-5 lg:top-24 lg:p-6"
        >
          {/* Mobile toolbar */}
          <div className="lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="min-w-0 flex-1">{searchInput("Search products")}</div>
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                aria-controls="mobile-filter-panel"
                className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-extrabold shadow-sm ring-1 transition ${
                  filtersOpen || activeFilterCount > 0
                    ? "bg-violet text-white ring-violet"
                    : "bg-white text-ink ring-ink/10 hover:ring-violet/40"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span
                    className="grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[11px] font-extrabold text-white"
                    aria-label={`${activeFilterCount} active filters`}
                  >
                    {activeFilterCount}
                  </span>
                )}
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${filtersOpen ? "rotate-180" : ""}`} />
              </button>
            </div>

            {/* Active filter chips stay visible while collapsed */}
            {activeChips.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Active filters">
                {activeChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1 rounded-full bg-violet/10 py-1 pl-2.5 pr-1 text-xs font-extrabold text-violet"
                  >
                    {chip.label}
                    <button
                      type="button"
                      onClick={chip.remove}
                      aria-label={`Remove ${chip.label} filter`}
                      className="grid h-5 w-5 place-items-center rounded-full transition hover:bg-violet hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-extrabold text-coral hover:underline"
                >
                  <RotateCcw className="h-3 w-3" /> Clear all
                </button>
              </div>
            )}

            <AnimatePresence initial={false}>
              {filtersOpen && (
                <motion.div
                  id="mobile-filter-panel"
                  role="region"
                  aria-label="Product filters"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="modal-scroll max-h-[calc(100dvh-370px)] overflow-y-auto overscroll-contain pt-4">
                    {filterFields("mobile", false)}
                    <div className="sticky bottom-0 mt-5 flex gap-2.5 bg-white pb-1 pt-2.5">
                      {hasActiveFilters && (
                        <button type="button" onClick={clearFilters} className="btn-secondary flex-1">
                          <RotateCcw className="h-4 w-4" /> Clear all
                        </button>
                      )}
                      <button type="button" onClick={() => setFiltersOpen(false)} className="btn-primary flex-1 whitespace-nowrap !px-4">
                        <Check className="h-4 w-4" /> Show {total} {total === 1 ? "result" : "results"}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Desktop sidebar */}
          <div className="hidden space-y-5 lg:block">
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
            {filterFields("desktop", true)}
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="btn-secondary w-full">
                <RotateCcw className="h-4 w-4" /> Clear all filters
              </button>
            )}
          </div>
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
