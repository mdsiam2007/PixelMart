"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CodeXml, Heart, LayoutDashboard, LogOut, Mail, Menu, Scale, Server, ShoppingCart, Sparkles, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { authClient, dashboardPath, useSessionUser } from "@/lib/auth-client";
import { useShop } from "./providers";
import { ThemeToggle } from "./theme";
import { Logo } from "./ui";

export function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isPending, sessionTimedOut } = useSessionUser();
  const { cartCount, compareIds } = useShop();
  const [open, setOpen] = useState(false);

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

  // Cinematic product landing is a standalone experience: no site header/footer.
  if (pathname.startsWith("/dashboard") || /^\/products\/[^/]+\/landing$/.test(pathname)) return <>{children}</>;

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
            <Link href="/ai-assistant" className={`inline-flex items-center gap-1.5 text-[15px] font-bold text-violet ${pathname === "/ai-assistant" ? "underline decoration-coral decoration-[3px] underline-offset-8" : ""}`}>
              <Sparkles className="h-4 w-4" /> AI Assistant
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
            ) : !isPending || sessionTimedOut ? (
              <>
                <Link href="/login" className="hidden text-sm font-extrabold md:block">Login</Link>
                <Link href="/register" className="btn-primary hidden !px-5 !py-2.5 md:inline-flex">Register</Link>
              </>
            ) : (
              <span className="hidden h-9 w-24 animate-pulse rounded-full bg-ink/[0.07] md:block" />
            )}
            <button className="rounded-full bg-white p-2.5 shadow-sm ring-1 ring-ink/[0.06] lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer: slides in from the right. */}
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <motion.div
              className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="absolute right-0 top-0 flex h-full w-[86vw] max-w-sm flex-col bg-cream shadow-2xl"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
            >
              <div className="flex items-center justify-between px-5 py-4">
                <Logo />
                <button className="rounded-full bg-white p-2.5 shadow-sm ring-1 ring-ink/[0.06]" onClick={() => setOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 pb-4" aria-label="Mobile">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={`block rounded-2xl px-4 py-3.5 font-bold shadow-sm transition ${pathname === link.href ? "bg-ink text-white" : "bg-white hover:text-violet"}`}
                  >
                    {link.label}
                  </Link>
                ))}
                <Link href="/ai-assistant" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3.5 font-bold text-violet shadow-sm">
                  <Sparkles className="h-4 w-4" /> AI Assistant
                </Link>
                <div className="grid grid-cols-3 gap-1.5 pt-2">
                  <Link href="/wishlist" onClick={() => setOpen(false)} className="relative flex flex-col items-center gap-1.5 rounded-2xl bg-white px-2 py-3.5 text-xs font-extrabold shadow-sm">
                    <Heart className="h-5 w-5 text-coral" /> Wishlist
                  </Link>
                  <Link href="/compare" onClick={() => setOpen(false)} className="relative flex flex-col items-center gap-1.5 rounded-2xl bg-white px-2 py-3.5 text-xs font-extrabold shadow-sm">
                    <Scale className="h-5 w-5" /> Compare
                    {compareIds.length > 0 && <span className="absolute right-2 top-2 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[10px] font-extrabold text-white">{compareIds.length}</span>}
                  </Link>
                  <Link href="/checkout" onClick={() => setOpen(false)} className="relative flex flex-col items-center gap-1.5 rounded-2xl bg-white px-2 py-3.5 text-xs font-extrabold shadow-sm">
                    <ShoppingCart className="h-5 w-5" /> Cart
                    {cartCount > 0 && <span className="absolute right-2 top-2 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[10px] font-extrabold text-white">{cartCount}</span>}
                  </Link>
                </div>
                <div className="pt-2">
                  <ThemeToggle withLabel className="w-full justify-center" />
                </div>
              </nav>
              <div className="space-y-1.5 border-t border-ink/[0.06] px-4 py-4">
                {!isPending && user ? (
                  <>
                    <Link href={dashboardPath(user.role)} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-2xl bg-white px-4 py-3.5 font-bold shadow-sm">
                      <LayoutDashboard className="h-5 w-5" /> Dashboard
                    </Link>
                    <Link href="/profile" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-2xl bg-white px-4 py-3.5 font-bold shadow-sm">
                      <UserRound className="h-5 w-5" /> Profile
                    </Link>
                    <button
                      onClick={() => { setOpen(false); void logout(); }}
                      className="flex w-full items-center gap-2.5 rounded-2xl bg-white px-4 py-3.5 text-left font-bold text-red-600 shadow-sm"
                    >
                      <LogOut className="h-5 w-5" /> Logout
                    </button>
                  </>
                ) : !isPending || sessionTimedOut ? (
                  <>
                    <Link href="/login" onClick={() => setOpen(false)} className="btn-secondary w-full">Login</Link>
                    <Link href="/register" onClick={() => setOpen(false)} className="btn-primary w-full">Register</Link>
                  </>
                ) : (
                  <span className="block h-12 animate-pulse rounded-2xl bg-ink/[0.07]" />
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <main className="flex-1">{children}</main>

      <footer className="mt-20 bg-ink text-white">
        <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Logo tone="light" />
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/65">
              A multi-vendor marketplace for UI kits, templates, source code, graphics and e-books from independent creators.
            </p>
            <div className="mt-5 flex gap-2">
              <a href="https://github.com/mdsiam2007" target="_blank" rel="noreferrer" aria-label="GitHub profile" title="GitHub profile" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-[11px] font-extrabold transition hover:bg-violet">GH</a>
              <a href="https://github.com/mdsiam2007/PixelMart" target="_blank" rel="noreferrer" aria-label="Client repository on GitHub" title="Client repository" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-violet"><CodeXml className="h-4 w-4" /></a>
              <a href="https://github.com/mdsiam2007/PixelMart_Server" target="_blank" rel="noreferrer" aria-label="Server repository on GitHub" title="Server repository" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-violet"><Server className="h-4 w-4" /></a>
              <Link href="/contact" aria-label="Contact us" title="Contact us" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-violet"><Mail className="h-4 w-4" /></Link>
            </div>
          </div>
          <div>
            <h3 className="font-extrabold">Marketplace</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/65">
              <li><Link className="hover:text-white" href="/explore">Explore Products</Link></li>
              <li><Link className="hover:text-white" href="/become-seller">Become a Seller</Link></li>
              <li><Link className="hover:text-white" href="/compare">Compare Products</Link></li>
              <li><Link className="hover:text-white" href="/#ai-recommendations">AI Recommendations</Link></li>
              <li><Link className="hover:text-white" href="/ai-assistant">AI Assistant</Link></li>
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
