"use client";

import { useEffect, useState } from "react";
import { Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ErrorState, TableSkeleton, asArray, idOf } from "@/components/dashboard-widgets";
import { ProductCard } from "@/components/product-card";
import { useShop } from "@/components/providers";
import { ArrowLink, EmptyState } from "@/components/ui";
import { apiData, errorMessage } from "@/lib/api";
import type { Product } from "@/lib/types";
import { useApi } from "@/lib/use-api";

/** Shared wishlist grid: buyer dashboard and the standalone /wishlist page
    (reachable by every role from the mobile bottom navigation). */
export function WishlistGrid() {
  const { data, error, loading, reload, setData } = useApi<Product[]>("/wishlist", { requireAuth: true });
  const { wishlistIds, wishlistLoaded, syncWishlist, removeWishlistId } = useShop();
  const [removing, setRemoving] = useState<string | null>(null);
  const fetched = asArray<Product>(data);
  // Once the shared wishlist state is resolved, derive the grid from it so
  // removing via a card heart (or anywhere else) drops the card instantly.
  // Before that, show the fetched list as-is rather than hiding everything.
  const products = wishlistLoaded ? fetched.filter((product) => wishlistIds.includes(idOf(product))) : fetched;

  // If this grid's fetch lands before the provider's, seed the shared state
  // from it so hearts and the mobile badge agree with what is on screen.
  useEffect(() => {
    if (data && !wishlistLoaded) syncWishlist(asArray<Product>(data).map((product) => idOf(product)));
  }, [data, wishlistLoaded, syncWishlist]);

  async function remove(product: Product) {
    if (!window.confirm(`Remove “${product.name}” from your wishlist?`)) return;
    setRemoving(idOf(product));
    try {
      await apiData(`/wishlist/${idOf(product)}`, { method: "DELETE" });
      setData((current) => asArray<Product>(current).filter((item) => idOf(item) !== idOf(product)));
      removeWishlistId(idOf(product));
      toast.success("Removed from wishlist");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRemoving(null);
    }
  }

  if (loading) return <TableSkeleton />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (products.length === 0) {
    return (
      <EmptyState
        title="Your wishlist is empty"
        message="Tap the heart on any product to save it here for later."
        action={<ArrowLink href="/explore">Discover products</ArrowLink>}
      />
    );
  }

  return (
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
  );
}
