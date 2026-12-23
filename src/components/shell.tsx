"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LogOut, Menu, Scale, ShoppingCart, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { authClient, dashboardPath, useSessionUser } from "@/lib/auth-client";
import { useShop } from "./providers";
import { ThemeToggle } from "./theme";
import { Logo } from "./ui";

export function XLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-label="X">
      <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.2l7.3-8.3L2.8 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20Z" />
    </svg>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isPending } = useSessionUser();
  const { cartCount, compareIds } = useShop();
  const [open, setOpen] = useState(false);

  if (pathname.startsWith("/dashboard")) return <>{children}</>;

  const links = [
    { href: "/", label: "Home" },
    { href: "/explore", label: "Explore Products" },
    { href: "/become-seller", label: "Become a Seller" },
  ];

  async function logout() {
    await authClient.signOut();
    toast.success("Signed out");
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-ink/[0.06] bg-cream/90 backdrop-blur-xl">
        <div className="container-x flex h-[72px] items-center justify-between gap-4">
          <Logo />
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Main">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`relative text-[15px] font-bold transition hover:text-violet ${pathname === link.href ? "text-ink after:absolute after:-bottom-2 after:left-0 after:h-[3px] after:w-full after:rounded-full after:bg-coral" : "text-ink/75"}`}
              >
                {link.label}
              </Link>
            ))}
            <Link href="/#ai-recommendations" className="inline-flex items-center gap-1.5 text-[15px] font-bold text-violet">
              <Sparkles className="h-4 w-4" /> AI Picks
            </Link>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link href="/compare" className="relative hidden rounded-full bg-white p-2.5 shadow-sm ring-1 ring-ink/[0.06] sm:block" aria-label="Compare products">
              <Scale className="h-5 w-5" />
              {compareIds.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[10px] font-extrabold text-white">{compareIds.length}</span>}
            </Link>
            <Link href="/checkout" className="relative rounded-full bg-white p-2.5 shadow-sm ring-1 ring-ink/[0.06]" aria-label="Cart">
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[10px] font-extrabold text-white">{cartCount}</span>}
            </Link>
            {!isPending && user ? (
              <>
                <Link href={dashboardPath(user.role)} className="hidden text-sm font-extrabold hover:text-violet md:block">Dashboard</Link>
                <button onClick={logout} className="hidden items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-ink md:inline-flex">
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </>
            ) : !isPending ? (
              <>
                <Link href="/login" className="hidden text-sm font-extrabold md:block">Login</Link>
                <Link href="/register" className="btn-primary hidden !px-5 !py-2.5 md:inline-flex">Register</Link>
              </>
            ) : (
              <span className="hidden h-9 w-24 animate-pulse rounded-full bg-ink/[0.07] md:block" />
            )}
            <button className="rounded-full bg-white p-2.5 shadow-sm ring-1 ring-ink/[0.06] lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="container-x grid gap-1 pb-5 lg:hidden" aria-label="Mobile">
            {links.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="rounded-xl bg-white px-4 py-3 font-bold shadow-sm">{link.label}</Link>
            ))}
            <Link href="/compare" onClick={() => setOpen(false)} className="rounded-xl bg-white px-4 py-3 font-bold shadow-sm">Compare Products</Link>
            {user ? (
              <>
                <Link href={dashboardPath(user.role)} onClick={() => setOpen(false)} className="rounded-xl bg-white px-4 py-3 font-bold shadow-sm">Dashboard</Link>
                <button onClick={logout} className="rounded-xl bg-white px-4 py-3 text-left font-bold shadow-sm">Logout</button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="rounded-xl bg-white px-4 py-3 font-bold shadow-sm">Login</Link>
                <Link href="/register" onClick={() => setOpen(false)} className="btn-primary mt-1">Register</Link>
              </>
            )}
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-20 bg-ink text-white">
        <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <div className="[&_a]:text-white"><Logo /></div>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/65">
              A multi-vendor marketplace for UI kits, templates, source code, graphics and e-books from independent creators.
            </p>
            <div className="mt-5 flex gap-2">
              {["Facebook", "Instagram", "LinkedIn", "YouTube"].map((label) => (
                <a key={label} href="#" aria-label={label} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-[11px] font-extrabold transition hover:bg-violet">{label.slice(0, 2)}</a>
              ))}
              <a href="#" aria-label="X" className="rounded-full bg-white/10 p-2.5 transition hover:bg-violet"><XLogo /></a>
            </div>
          </div>
          <div>
            <h3 className="font-extrabold">Marketplace</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/65">
              <li><Link className="hover:text-white" href="/explore">Explore Products</Link></li>
              <li><Link className="hover:text-white" href="/become-seller">Become a Seller</Link></li>
              <li><Link className="hover:text-white" href="/compare">Compare Products</Link></li>
              <li><Link className="hover:text-white" href="/#ai-recommendations">AI Recommendations</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-extrabold">Company</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/65">
              <li><Link className="hover:text-white" href="/about">About</Link></li>
              <li><Link className="hover:text-white" href="/contact">Contact</Link></li>
              <li><Link className="hover:text-white" href="/privacy">Privacy Policy</Link></li>
              <li><Link className="hover:text-white" href="/terms">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-extrabold">Contact</h3>
            <p className="mt-4 text-sm leading-6 text-white/65">Dhaka, Bangladesh<br />support@pixelmart.example<br />Creator support, Monday–Saturday</p>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-white/50">
          © {new Date().getFullYear()} PixelMart. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
