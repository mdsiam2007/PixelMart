"use client";

import { useState } from "react";
import { Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard-shell";
import { ErrorState, TableSkeleton, asArray, idOf } from "@/components/dashboard-widgets";
import { ProductCard } from "@/components/product-card";
import { ArrowLink, EmptyState } from "@/components/ui";
import { apiData, errorMessage } from "@/lib/api";
import type { Product } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function BuyerWishlistPage() {
  const { data, error, loading, reload, setData } = useApi<Product[]>("/wishlist");
  const [removing, setRemoving] = useState<string | null>(null);
  const products = asArray<Product>(data);

  async function remove(product: Product) {
    if (!window.confirm(`Remove “${product.name}” from your wishlist?`)) return;
    setRemoving(idOf(product));
    try {
      await apiData(`/wishlist/${idOf(product)}`, { method: "DELETE" });
      setData((current) => asArray<Product>(current).filter((item) => idOf(item) !== idOf(product)));
      toast.success("Removed from wishlist");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRemoving(null);
    }
  }

  return (
    <DashboardShell role="buyer" title="Wishlist" subtitle="Products you saved for later.">
      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && products.length === 0 && (
        <EmptyState
          title="Your wishlist is empty"
          message="Tap the heart on any product to save it here for later."
          action={<ArrowLink href="/products">Discover products</ArrowLink>}
        />
      )}
      {!loading && !error && products.length > 0 && (
        <>
          <p className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-slate-500">
            <Heart className="h-4 w-4 text-coral" /> {products.length} saved product{products.length === 1 ? "" : "s"}
          </p>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {products.map((product) => (
              <div key={idOf(product)} className="flex flex-col gap-2">
                <ProductCard product={product} />
                <button
                  type="button"
                  disabled={removing === idOf(product)}
                  onClick={() => remove(product)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-extrabold text-red-600 ring-1 ring-red-100 transition hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" /> {removing === idOf(product) ? "Removing…" : "Remove from wishlist"}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </DashboardShell>
  );
}
