import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Download, SearchCheck, Sparkles, Store, TrendingUp } from "lucide-react";

export const metadata: Metadata = {
  title: "About",
  description: "PixelMart is a multi-vendor marketplace for UI kits, templates, source code, graphics and e-books from independent creators.",
};

const VALUES = [
  {
    icon: SearchCheck,
    title: "Quality first",
    text: "Every product is reviewed by our admin team before it is listed, so buyers get exactly what the preview promises.",
  },
  {
    icon: BadgeCheck,
    title: "Creators you can trust",
    text: "Seller verification, public store profiles and real buyer reviews make it easy to choose with confidence.",
  },
  {
    icon: Download,
    title: "Instant delivery",
    text: "Digital products should not wait. Downloads unlock in your library the moment payment succeeds.",
  },
  {
    icon: TrendingUp,
    title: "Fair earnings",
    text: "Independent creators keep the majority of every sale, with dashboards, coupons and analytics to help them grow.",
  },
];

export default function AboutPage() {
  return (
    <section className="container-x py-14 sm:py-20">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-violet shadow-sm ring-1 ring-ink/[0.06]">
          <Sparkles className="h-3.5 w-3.5 text-coral" /> About PixelMart
        </span>
        <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl">
          Digital products for people who build.
        </h1>
        <p className="mt-5 text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
          PixelMart is a multi-vendor marketplace where independent designers, developers and writers sell UI kits, templates,
          source code, graphics and e-books — and where builders find production-ready assets without starting from a blank canvas.
        </p>
      </div>

      <div className="mx-auto mt-12 grid max-w-5xl gap-6 sm:grid-cols-2">
        {VALUES.map(({ icon: Icon, title, text }) => (
          <article key={title} className="card h-full p-7">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet/10 text-violet">
              <Icon className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold text-ink">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
          </article>
        ))}
      </div>

      <div className="mx-auto mt-12 max-w-3xl space-y-5 text-[15px] leading-7 text-slate-600">
        <p>
          We started PixelMart because great digital products were scattered across personal stores, social posts and file-sharing
          links — hard to discover, harder to trust, and painful to deliver. PixelMart brings them into one reviewed marketplace with
          secure checkout through Stripe and SSLCommerz, wishlists, side-by-side comparison, coupons and AI-powered recommendations
          that match products to the project you are actually building.
        </p>
        <p>
          For creators, PixelMart is a store without the overhead: publish a product, pass a quick quality review, and start selling
          with order tracking, earnings reports and update notices for your buyers. For buyers, it is a library of assets that stays
          organised, re-downloadable and up to date.
        </p>
      </div>

      <div className="relative mx-auto mt-14 max-w-5xl overflow-hidden rounded-[2rem] bg-ink px-6 py-12 text-center text-white shadow-[0_24px_60px_rgba(22,20,43,0.28)] sm:px-12">
        <Store className="absolute -right-6 -top-6 h-40 w-40 text-white/[0.06]" aria-hidden />
        <h2 className="relative text-3xl font-extrabold tracking-tight">Ready to build something?</h2>
        <p className="relative mx-auto mt-3 max-w-xl text-sm leading-6 text-white/70">
          Browse the marketplace for your next asset — or open a store and sell your own work to builders everywhere.
        </p>
        <div className="relative mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/explore" className="btn-primary">
            Explore Products <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/become-seller"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-extrabold text-ink shadow-lg transition hover:-translate-y-0.5"
          >
            Become a Seller
          </Link>
        </div>
      </div>
    </section>
  );
}
