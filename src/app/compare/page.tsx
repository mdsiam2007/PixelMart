"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Scale, Trash2, X } from "lucide-react";
import { dateText, effectivePrice, money } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useShop } from "@/components/providers";
import { Badge, EmptyState, LoadingState, Stars, TableWrap, tdClass, thClass } from "@/components/ui";

export default function ComparePage() {
  const { compareIds, toggleCompare, clearCompare } = useShop();
  const ids = compareIds.slice(0, 3);
  const compareState = useApi<Product[]>(ids.length > 0 ? `/products/compare?ids=${ids.map(encodeURIComponent).join(",")}` : null);
  const products = (compareState.data ?? []).slice(0, 3);

  const rows: Array<{ label: string; render: (product: Product) => ReactNode }> = [
    {
      label: "Price",
      render: (product) => (
        <span className="flex flex-wrap items-baseline gap-2">
          <span className="text-xl font-extrabold text-ink">{money(effectivePrice(product))}</span>
          {product.discountPrice && product.discountPrice < product.regularPrice && (
            <span className="text-sm font-semibold text-slate-400 line-through">{money(product.regularPrice)}</span>
          )}
        </span>
      ),
    },
    {
      label: "Discount price",
      render: (product) =>
        product.discountPrice && product.discountPrice < product.regularPrice ? money(product.discountPrice) : "No discount",
    },
    { label: "Category", render: (product) => product.categoryName || "—" },
    { label: "File type", render: (product) => product.fileType || "—" },
    { label: "File size", render: (product) => product.fileSize || "—" },
    {
      label: "Rating",
      render: (product) => <Stars rating={product.averageRating} count={product.reviewCount} />,
    },
    {
      label: "Seller",
      render: (product) => (
        <Link href={`/sellers/${product.sellerId}`} className="inline-flex items-center gap-1.5 font-bold text-violet hover:underline">
          {product.sellerName || "PixelMart Creator"}
          {product.sellerVerified && <BadgeCheck className="h-4 w-4" aria-label="Verified seller" />}
        </Link>
      ),
    },
    { label: "Total sales", render: (product) => (typeof product.totalSales === "number" ? product.totalSales : "—") },
    { label: "Last updated", render: (product) => dateText(product.updatedAt || product.createdAt) },
    {
      label: "Tags",
      render: (product) =>
        product.tags && product.tags.length > 0 ? (
          <span className="flex flex-wrap gap-1.5">
            {product.tags.slice(0, 5).map((tag) => (
              <Badge key={tag} tone="slate">
                {tag}
              </Badge>
            ))}
          </span>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <section className="container-x py-12 sm:py-16">
      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-coral">Side by side</p>
      <div className="mt-1.5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Compare Products</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Compare up to three digital products on price, rating, file details and seller — then pick the one that fits your project.
          </p>
        </div>
        {ids.length > 0 && (
          <button type="button" onClick={clearCompare} className="btn-secondary">
            <Trash2 className="h-4 w-4 text-coral" /> Clear Comparison
          </button>
        )}
      </div>

      <div className="mt-9">
        {ids.length === 0 ? (
          <EmptyState
            title="Nothing to compare yet"
            message="Tap the compare icon on any product card to add it here. You can compare up to three products side by side."
            action={
              <Link href="/explore" className="btn-primary">
                Explore Products
              </Link>
            }
          />
        ) : compareState.loading ? (
          <LoadingState label="Loading comparison…" />
        ) : compareState.error ? (
          <EmptyState
            title="We could not load the comparison"
            message={compareState.error}
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" onClick={() => void compareState.reload()} className="btn-primary">
                  Try Again
                </button>
                <button type="button" onClick={clearCompare} className="btn-secondary">
                  Clear Comparison
                </button>
              </div>
            }
          />
        ) : products.length === 0 ? (
          <EmptyState
            title="These products are no longer available"
            message="The products in your comparison may have been removed or archived. Clear the list and pick new products to compare."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link href="/explore" className="btn-primary">
                  Explore Products
                </Link>
                <button type="button" onClick={clearCompare} className="btn-secondary">
                  Clear Comparison
                </button>
              </div>
            }
          />
        ) : (
          <>
            {products.length < ids.length && (
              <p className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 ring-1 ring-amber-200">
                Some products in your comparison are no longer available and could not be shown.
              </p>
            )}
            {products.length === 1 && (
              <p className="mb-5 flex items-center gap-2 rounded-2xl bg-violet/[0.07] px-4 py-3 text-sm font-semibold text-ink ring-1 ring-violet/15">
                <Scale className="h-4 w-4 shrink-0 text-violet" />
                Add one or two more products from Explore to compare them side by side.
              </p>
            )}

            {/* Product headers */}
            <div className={`grid gap-6 ${products.length === 3 ? "md:grid-cols-3" : products.length === 2 ? "md:grid-cols-2" : "md:max-w-md"}`}>
              {products.map((product) => (
                <article key={product.id} className="card overflow-hidden">
                  <div className="relative aspect-[16/10] bg-violet/10">
                    <Image
                      src={product.thumbnailUrl}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => toggleCompare(product.id)}
                      aria-label={`Remove ${product.name} from comparison`}
                      className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-lg transition hover:scale-105 hover:text-red-600"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                    <span className="absolute left-3 top-3">
                      <Badge tone="violet">{product.categoryName || product.fileType}</Badge>
                    </span>
                  </div>
                  <div className="p-5">
                    <h2 className="line-clamp-2 min-h-12 text-[17px] font-extrabold leading-6 text-ink">{product.name}</h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">{product.shortDescription}</p>
                    <Link href={`/products/${product.id}`} className="btn-details mt-4">
                      View Details
                      <span className="arrow-chip">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            {/* Comparison table */}
            <div className="mt-8">
              <TableWrap>
                <thead>
                  <tr>
                    <th className={thClass}>Feature</th>
                    {products.map((product) => (
                      <th key={product.id} className={thClass}>
                        <span className="line-clamp-1 normal-case tracking-normal text-ink">{product.name}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className={`${tdClass} whitespace-nowrap font-extrabold text-ink`}>
                        {row.label}
                      </th>
                      {products.map((product) => (
                        <td key={product.id} className={tdClass}>
                          {row.render(product)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
