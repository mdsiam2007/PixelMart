"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck, BarChart3, Boxes, CreditCard, Heart, Home, LayoutDashboard, LogOut, Menu, MessageSquareText,
  Package, PlusCircle, Receipt, Settings, ShoppingBag, Store, TicketPercent, UserRound, Users, Wallet, X,
} from "lucide-react";
import clsx from "clsx";
import { authClient, useSessionUser } from "@/lib/auth-client";
import type { Role } from "@/lib/types";
import { Guard } from "./guard";
import { ThemeToggle } from "./theme";
import { Badge, Logo } from "./ui";

const NAV: Record<Role, Array<{ href: string; label: string; icon: ReactNode }>> = {
  buyer: [
    { href: "/dashboard/buyer", label: "Overview", icon: <LayoutDashboard className="h-5 w-5" /> },
    { href: "/dashboard/buyer/purchases", label: "My Purchases", icon: <ShoppingBag className="h-5 w-5" /> },
    { href: "/dashboard/buyer/reviews", label: "My Reviews", icon: <MessageSquareText className="h-5 w-5" /> },
    { href: "/dashboard/buyer/wishlist", label: "Wishlist", icon: <Heart className="h-5 w-5" /> },
    { href: "/become-seller", label: "Become a Seller", icon: <Store className="h-5 w-5" /> },
    { href: "/dashboard/buyer/profile", label: "Profile", icon: <UserRound className="h-5 w-5" /> },
  ],
  seller: [
    { href: "/dashboard/seller", label: "Overview", icon: <LayoutDashboard className="h-5 w-5" /> },
    { href: "/dashboard/seller/products/add", label: "Add Product", icon: <PlusCircle className="h-5 w-5" /> },
    { href: "/dashboard/seller/products", label: "My Products", icon: <Package className="h-5 w-5" /> },
    { href: "/dashboard/seller/sales", label: "Sales", icon: <Receipt className="h-5 w-5" /> },
    { href: "/dashboard/seller/earnings", label: "Earnings", icon: <Wallet className="h-5 w-5" /> },
    { href: "/dashboard/seller/reviews", label: "Reviews", icon: <MessageSquareText className="h-5 w-5" /> },
    { href: "/dashboard/seller/profile", label: "Seller Profile", icon: <Store className="h-5 w-5" /> },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: <BarChart3 className="h-5 w-5" /> },
    { href: "/dashboard/admin/users", label: "Users", icon: <Users className="h-5 w-5" /> },
    { href: "/dashboard/admin/sellers", label: "Seller Applications", icon: <BadgeCheck className="h-5 w-5" /> },
    { href: "/dashboard/admin/products", label: "Products", icon: <Boxes className="h-5 w-5" /> },
    { href: "/dashboard/admin/orders", label: "Orders", icon: <ShoppingBag className="h-5 w-5" /> },
    { href: "/dashboard/admin/payments", label: "Payments", icon: <CreditCard className="h-5 w-5" /> },
    { href: "/dashboard/admin/reviews", label: "Reviews", icon: <MessageSquareText className="h-5 w-5" /> },
    { href: "/dashboard/admin/coupons", label: "Coupons", icon: <TicketPercent className="h-5 w-5" /> },
  ],
};

export function DashboardShell({ role, title, subtitle, children }: { role: Role; title: string; subtitle?: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useSessionUser();
  const [open, setOpen] = useState(false);
  const avatar = user?.profileImage || user?.image;

  // Lock body scroll and close on Esc while the mobile drawer is open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open ]);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Logo />
        <button className="rounded-full p-2 hover:bg-ink/5 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
      </div>
      <div className="mx-4 rounded-3xl bg-cream p-4">
        <div className="flex items-center gap-3">
          {avatar ? (
            <Image src={avatar} alt={user?.name || "User"} width={44} height={44} className="h-11 w-11 rounded-full object-cover" />
          ) : (
            <span className="grid h-11 w-11 place-items-center rounded-full bg-violet font-extrabold text-white">{user?.name?.slice(0, 1) || "P"}</span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold">{user?.name || "PixelMart user"}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
        </div>
        <div className="mt-3"><Badge>{role} dashboard</Badge></div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Dashboard">
        {NAV[role].map((item) => {
          const active = item.href === `/dashboard/${role}` ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={clsx(
                "flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold transition",
                active ? "bg-ink text-white shadow-lg shadow-ink/15" : "text-slate-600 hover:bg-violet/[0.07] hover:text-ink",
              )}
            >
              {item.icon} {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 border-t border-ink/[0.06] p-3">
        <Link href="/" className="flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold text-slate-600 hover:bg-violet/[0.07]"><Home className="h-5 w-5" /> Back to store</Link>
        <button
          onClick={async () => { await authClient.signOut(); router.push("/"); }}
          className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-sm font-bold text-slate-600 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-5 w-5" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <Guard role={role}>
      <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[280px_1fr]">
        <aside className="sticky top-0 hidden h-screen border-r border-ink/[0.06] bg-white lg:block">{sidebar}</aside>
        {/* Mobile dashboard drawer: slides in from the right, like the public menu. */}
        <AnimatePresence>
          {open && (
            <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard menu">
              <motion.div
                className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
              />
              <motion.aside
                className="absolute right-0 top-0 h-full w-[86vw] max-w-xs bg-white shadow-2xl"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "tween", duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
                style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
              >
                {sidebar}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>
        <div className="min-w-0">
          <header className="sticky top-0 z-30 border-b border-ink/[0.06] bg-cream/90 backdrop-blur-xl">
            <div className="flex items-center gap-3 px-4 py-4 sm:px-7">
              <button className="rounded-full bg-white p-2.5 shadow-sm lg:hidden" onClick={() => setOpen(true)} aria-label="Open dashboard menu"><Menu className="h-5 w-5" /></button>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h1>
                {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
              </div>
              <span className="ml-auto hidden items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-bold text-slate-500 shadow-sm sm:inline-flex"><Settings className="h-4 w-4" /> {role}</span>
              <ThemeToggle className="ml-auto sm:ml-0" />
            </div>
          </header>
          <main className="px-4 py-6 sm:px-7 sm:py-8">{children}</main>
        </div>
      </div>
    </Guard>
  );
}
