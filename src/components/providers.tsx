"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Toaster, toast } from "sonner";
import type { Product } from "@/lib/types";
import { effectivePrice } from "@/lib/format";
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
  addToCart: (product: Product, silent?: boolean) => void;
  removeFromCart: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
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
  const [cart, setCart] = useState<CartItem[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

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
    [addToCart, cart, compareIds],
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
