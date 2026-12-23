import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgePercent,
  Heart,
  Info,
  Scale,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import { ChatPanel } from "@/components/chatbot";

export const metadata: Metadata = {
  title: "AI Assistant",
  description:
    "Chat with the PixelMart Assistant to find digital products, learn how buying and selling work, and get help with wishlist, compare and coupons.",
};

const CAPABILITIES = [
  {
    icon: Search,
    title: "Find the right product",
    text: "Describe what you are building — a dashboard UI kit, Notion template, icon pack — and the assistant suggests real products from the marketplace with prices and ratings.",
  },
  {
    icon: ShoppingBag,
    title: "How buying works",
    text: "Cart, checkout, Stripe and SSLCommerz payment, and how you securely download your files after payment.",
  },
  {
    icon: Store,
    title: "Become a seller",
    text: "Every account starts as a Buyer. The assistant walks you through applying to sell, admin approval, and listing your first product.",
  },
  {
    icon: Heart,
    title: "Wishlist & compare",
    text: "Save products for later, compare up to three side by side, and pick the one that fits your project and budget.",
  },
  {
    icon: BadgePercent,
    title: "Coupons & pricing",
    text: "Ask about discount coupons at checkout and how seller earnings are split on every sale.",
  },
  {
    icon: Scale,
    title: "Honest guidance",
    text: "The assistant only recommends approved marketplace products and says so when it cannot find a good match.",
  },
];

const EXAMPLES = [
  "Show me a good UI kit for a SaaS dashboard",
  "I need a portfolio template under $30",
  "How do I become a seller on PixelMart?",
  "How does payment and download work?",
  "Which coupon can I use at checkout?",
  "Compare two products for me — how?",
];

export default function AiAssistantPage() {
  return (
    <div className="container-x py-10 sm:py-14">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-violet/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-violet">
          <Sparkles className="h-3.5 w-3.5" /> PixelMart Assistant
        </span>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          Chat with our AI Assistant
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-slate-600">
          Looking for a template, UI kit or e-book? Not sure how buying, selling or coupons work?
          Ask the assistant — it searches the real PixelMart catalogue and answers in seconds.
          Your chat is saved on this device, so you can continue here or from the chat button on
          any page.
        </p>
      </div>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_440px]">
        {/* Chatbot details */}
        <section aria-label="What the assistant can do" className="order-2 lg:order-1">
          <h2 className="text-xl font-extrabold text-ink">What can it help with?</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {CAPABILITIES.map((item) => (
              <article
                key={item.title}
                className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/[0.05]"
              >
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet/10 text-violet">
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 font-extrabold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">{item.text}</p>
              </article>
            ))}
          </div>

          <h2 className="mt-10 text-xl font-extrabold text-ink">Try asking</h2>
          <ul className="mt-4 space-y-2.5">
            {EXAMPLES.map((example) => (
              <li
                key={example}
                className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-ink/85 shadow-sm ring-1 ring-ink/[0.05]"
              >
                “{example}”
              </li>
            ))}
          </ul>

          <div className="mt-8 flex gap-3 rounded-3xl bg-amber-50 px-5 py-4 ring-1 ring-amber-200">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <p className="text-sm leading-6 text-amber-900">
              AI answers can occasionally be wrong or out of date. Please verify the price,
              licence and details on the product page before buying — and if you need a human,
              visit our{" "}
              <Link href="/contact" className="font-extrabold underline underline-offset-2">
                contact page
              </Link>
              .
            </p>
          </div>
        </section>

        {/* Dedicated chat */}
        <section
          aria-label="Chat with PixelMart Assistant"
          className="order-1 overflow-hidden rounded-[1.75rem] shadow-[0_24px_60px_rgba(22,20,43,0.18)] ring-1 ring-ink/10 lg:order-2 lg:sticky lg:top-24"
        >
          <div className="h-[min(640px,calc(100dvh-9rem))] min-h-[480px]">
            <ChatPanel variant="page" />
          </div>
        </section>
      </div>
    </div>
  );
}
