"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, Home, Scale, Store, UserRound } from "lucide-react";
import clsx from "clsx";
import { useSessionUser } from "@/lib/auth-client";
import { apiData } from "@/lib/api";
import { useShop } from "./providers";

/**
 * App-style bottom navigation for logged-in users on mobile:
 * Home, Wishlist, Store, Compare, Profile. Hidden for guests, hidden while
 * the session is still resolving (no guest/logged-in flicker), hidden on
 * md+ screens. Sits below modals (z-70) and drawers (z-50).
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, isPending } = useSessionUser();
  const { compareIds } = useShop();
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    apiData<unknown[]>("/wishlist")
      .then((items) => {
        if (!cancelled && Array.isArray(items)) setWishlistCount(items.length);
      })
      .catch(() => {
        // Badge is decorative; a failed fetch must not break navigation.
      });
    return () => {
      cancelled = true;
    };
  }, [user, pathname]);

  if (isPending || !user) return null;

  const profileHref =
    user.role === "seller"
      ? "/dashboard/seller/profile"
      : user.role === "buyer"
        ? "/dashboard/buyer/profile"
        : "/profile";

  const items = [
    { href: "/", label: "Home", icon: Home, badge: 0, active: pathname === "/" },
    {
      href: "/wishlist",
      label: "Wishlist",
      icon: Heart,
      badge: wishlistCount,
      active: pathname === "/wishlist" || pathname === "/dashboard/buyer/wishlist",
    },
    {
      href: "/explore",
      label: "Store",
      icon: Store,
      badge: 0,
      active: pathname.startsWith("/explore") || pathname.startsWith("/products"),
    },
    { href: "/compare", label: "Compare", icon: Scale, badge: compareIds.length, active: pathname === "/compare" },
    {
      href: profileHref,
      label: "Profile",
      icon: UserRound,
      badge: 0,
      active: pathname === profileHref || pathname === "/profile",
    },
  ];

  return (
    <>
      {/* Spacer so page content/footer is never hidden behind the fixed bar. */}
      <div aria-hidden className="h-[calc(4.25rem+env(safe-area-inset-bottom))] md:hidden" />
      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/[0.08] bg-cream/92 backdrop-blur-xl md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-5">
          {items.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={clsx(
                "relative flex flex-col items-center gap-0.5 px-1 pb-2 pt-2.5 text-[11px] font-extrabold transition",
                item.active ? "text-violet" : "text-slate-500 hover:text-ink",
              )}
            >
              {item.active && <span className="absolute top-0 h-[3px] w-10 rounded-full bg-violet" aria-hidden />}
              <span className="relative">
                <item.icon className="h-6 w-6" strokeWidth={item.active ? 2.4 : 2} />
                {item.badge > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-coral px-1 text-[10px] font-extrabold text-white">
                    {item.badge}
                  </span>
                )}
              </span>
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
