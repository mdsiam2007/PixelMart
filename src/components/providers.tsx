"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Toaster, toast } from "sonner";
import type { Product } from "@/lib/types";
import { effectivePrice } from "@/lib/format";
import { apiData, errorMessage } from "@/lib/api";
import { useSessionUser } from "@/lib/auth-client";
import { useTheme } from "./theme";

export interface CartItem {
  productId: string;
  name: string;
  thumbnailUrl: string;
  categoryName?: string;
  sellerName?: string;
  price: number;
  regularPrice: number;
  quantity: number;
}

interface ShopState {
  cart: CartItem[];
  compareIds: string[];
  /** Product ids saved in the signed-in buyer's wishlist (server-backed). */
  wishlistIds: string[];
  /** True once the wishlist for the current session has been resolved. */
  wishlistLoaded: boolean;
  addToCart: (product: Product, silent?: boolean) => void;
  removeFromCart: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
  /** Add when unsaved, remove when saved. Optimistic; rolls back on error. */
  toggleWishlist: (productId: string) => Promise<void>;
  /** Replace wishlist ids from a trusted fetch (e.g. the wishlist grid). */
  syncWishlist: (productIds: string[]) => void;
  removeWishlistId: (productId: string) => void;
  cartCount: number;
  subtotal: number;
}

const ShopContext = createContext<ShopState | null>(null);

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function Providers({ children }: { children: ReactNode }) {
  const { dark } = useTheme();
  const { user, isPending: sessionPending } = useSessionUser();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [wishlistIds, setWishlistIdsState] = useState<string[]>([]);
  const [wishlistLoaded, setWishlistLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const wishlistIdsRef = useRef<string[]>([]);
  const wishlistBusyRef = useRef<Set<string>>(new Set());
  // Set when the user/grid changes wishlist state while the initial fetch is
  // still in flight, so the fetch cannot overwrite the newer state.
  const wishlistDirtyRef = useRef(false);

  const setWishlistIds = useCallback((next: string[] | ((ids: string[]) => string[])) => {
    const value = typeof next === "function" ? next(wishlistIdsRef.current) : next;
    wishlistIdsRef.current = value;
    setWishlistIdsState(value);
  }, []);

  // Wishlist is buyer-only on the server. Load it once per buyer account so
  // every heart button, the details page and the mobile badge share one
  // state; clear it for guests and non-buyer roles.
  const userId = user?.id;
  const userRole = user?.role;
  /* eslint-disable react-hooks/set-state-in-effect -- resetting wishlist
     state when the signed-in account changes is the synchronization here */
  useEffect(() => {
    if (sessionPending) return;
    if (!userId || userRole !== "buyer") {
      setWishlistIds([]);
      setWishlistLoaded(true);
      return;
    }
    let cancelled = false;
    wishlistDirtyRef.current = false;
    setWishlistIds([]);
    setWishlistLoaded(false);
    apiData<Array<{ id?: string; _id?: string }>>("/wishlist")
      .then((items) => {
        if (cancelled) return;
        if (!wishlistDirtyRef.current) {
          const ids = (Array.isArray(items) ? items : [])
            .map((item) => item.id ?? item._id)
            .filter((id): id is string => Boolean(id));
          setWishlistIds(Array.from(new Set(ids)));
        }
        setWishlistLoaded(true);
      })
      .catch(() => {
        // Leave wishlistLoaded false: hearts fall back to unsaved, toggling
        // still talks to the API, and the wishlist grid can seed the state
        // from its own fetch instead of being filtered to empty.
      });
    return () => {
      cancelled = true;
    };
  }, [sessionPending, userId, userRole, setWishlistIds]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (wishlistBusyRef.current.has(productId)) return;
      const saved = wishlistIdsRef.current.includes(productId);
      wishlistBusyRef.current.add(productId);
      wishlistDirtyRef.current = true;
      // Optimistic: the heart fills/unfills the moment it is tapped.
      setWishlistIds((ids) => (saved ? ids.filter((id) => id !== productId) : [...ids, productId]));
      try {
        if (saved) {
          await apiData(`/wishlist/${encodeURIComponent(productId)}`, { method: "DELETE" });
          toast.success("Removed from wishlist");
        } else {
          await apiData("/wishlist", { method: "POST", body: JSON.stringify({ productId }) });
          toast.success("Saved to wishlist");
        }
      } catch (error) {
        // Roll back to the pre-tap state so the icon never lies.
        setWishlistIds((ids) =>
          saved
            ? ids.includes(productId)
              ? ids
              : [...ids, productId]
            : ids.filter((id) => id !== productId),
        );
        toast.error(errorMessage(error));
      } finally {
        wishlistBusyRef.current.delete(productId);
      }
    },
    [setWishlistIds],
  );

  const syncWishlist = useCallback(
    (productIds: string[]) => {
      wishlistDirtyRef.current = true;
      setWishlistIds(Array.from(new Set(productIds)));
      setWishlistLoaded(true);
    },
    [setWishlistIds],
  );

  const removeWishlistId = useCallback(
    (productId: string) => {
      wishlistDirtyRef.current = true;
      setWishlistIds((ids) => ids.filter((id) => id !== productId));
    },
    [setWishlistIds],
  );

  useEffect(() => {
    // Hydrate browser-only cart state after mount to avoid SSR mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCart(read("pixelmart-cart", []));
    setCompareIds(read("pixelmart-compare", []));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem("pixelmart-cart", JSON.stringify(cart));
  }, [cart, ready]);

  useEffect(() => {
    if (ready) localStorage.setItem("pixelmart-compare", JSON.stringify(compareIds));
  }, [compareIds, ready]);

  const addToCart = useCallback((product: Product, silent = false) => {
    setCart((items) => {
      const existing = items.find((item) => item.productId === product.id);
      if (existing) return items;
      return [
        ...items,
        {
          productId: product.id,
          name: product.name,
          thumbnailUrl: product.thumbnailUrl,
          categoryName: product.categoryName,
          sellerName: product.sellerName,
          price: effectivePrice(product),
          regularPrice: product.regularPrice,
          quantity: 1,
        },
      ];
    });
    if (!silent) toast.success("Added to cart");
  }, []);

  const value = useMemo<ShopState>(
    () => ({
      cart,
      compareIds,
      wishlistIds,
      wishlistLoaded,
      toggleWishlist,
      syncWishlist,
      removeWishlistId,
      addToCart,
      removeFromCart: (productId) => setCart((items) => items.filter((item) => item.productId !== productId)),
      setQuantity: (productId, quantity) =>
        setCart((items) =>
          items.map((item) => (item.productId === productId ? { ...item, quantity: Math.min(5, Math.max(1, quantity)) } : item)),
        ),
      clearCart: () => setCart([]),
      toggleCompare: (productId) =>
        setCompareIds((ids) => {
          if (ids.includes(productId)) return ids.filter((id) => id !== productId);
          if (ids.length >= 3) {
            toast.error("You can compare up to 3 products");
            return ids;
          }
          toast.success("Added to comparison");
          return [...ids, productId];
        }),
      clearCompare: () => setCompareIds([]),
      cartCount: cart.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    }),
    [addToCart, cart, compareIds, wishlistIds, wishlistLoaded, toggleWishlist, syncWishlist, removeWishlistId],
  );

  return (
    <ShopContext.Provider value={value}>
      {children}
      <Toaster richColors theme={dark ? "dark" : "light"} position="top-right" toastOptions={{ style: { borderRadius: 14 } }} />
    </ShopContext.Provider>
  );
}

export function useShop() {
  const value = useContext(ShopContext);
  if (!value) throw new Error("useShop must be used inside Providers");
  return value;
}
