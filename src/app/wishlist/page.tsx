"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SectionHeading, LoadingState } from "@/components/ui";
import { WishlistGrid } from "@/components/wishlist-grid";
import { useSessionUser } from "@/lib/auth-client";

/** Standalone wishlist for every role (the buyer dashboard keeps its own).
    Guests are sent to login and returned here afterwards. */
export default function WishlistPage() {
  const router = useRouter();
  const { user, isPending } = useSessionUser();

  useEffect(() => {
    if (!isPending && !user) router.replace("/login?redirect=/wishlist");
  }, [isPending, user, router]);

  return (
    <div className="container-x py-10 sm:py-14">
      <SectionHeading eyebrow="Saved for later" title="My Wishlist" message="Products you saved from the marketplace, ready whenever you are." />
      {isPending || !user ? <LoadingState label="Loading your wishlist…" /> : <WishlistGrid />}
    </div>
  );
}
