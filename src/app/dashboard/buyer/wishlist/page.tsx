"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { WishlistGrid } from "@/components/wishlist-grid";

export default function BuyerWishlistPage() {
  return (
    <DashboardShell role="buyer" title="Wishlist" subtitle="Products you saved for later.">
      <WishlistGrid />
    </DashboardShell>
  );
}
