import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "The terms that govern buying and selling digital products on PixelMart.",
};

const SECTIONS: Array<{ heading: string; paragraphs: string[] }> = [
  {
    heading: "The marketplace",
    paragraphs: [
      "PixelMart is a multi-vendor marketplace for digital products such as UI kits, templates, source code, graphics and e-books. Products are created and owned by independent sellers; PixelMart provides the platform, review process, checkout and delivery infrastructure.",
      "By creating an account or using PixelMart you agree to these terms. If you do not agree, please do not use the marketplace.",
    ],
  },
  {
    heading: "Accounts and roles",
    paragraphs: [
      "Accounts are registered as buyers, sellers or admins. You are responsible for keeping your login credentials secure and for all activity under your account. Providing false information, impersonating others, or attempting to access another user's account or private files is prohibited and may lead to account suspension.",
    ],
  },
  {
    heading: "Buying digital products",
    paragraphs: [
      "Prices are shown in US dollars unless stated otherwise. Payment is processed through Stripe or SSLCommerz, and your download unlocks in your buyer library once payment succeeds. Because digital products are delivered instantly, completed purchases are generally non-refundable; if a file is corrupt, materially different from its description, or never delivered, contact support and we will investigate.",
      "Unless a product states a different licence, your purchase grants you a non-exclusive licence to use the product in your own projects. You may not resell, redistribute or share the raw product files, or claim the work as your own.",
    ],
  },
  {
    heading: "Selling on PixelMart",
    paragraphs: [
      "Sellers must own the rights to everything they list. Products pass an admin review before publication, and PixelMart may reject, archive or remove listings that infringe copyright, mislead buyers, or violate these terms. Significant edits to an approved product return it to pending review.",
      "PixelMart deducts a platform commission from each verified sale and pays out the seller's share according to the earnings shown in the seller dashboard. Sellers are responsible for the accuracy of their listings, support for their buyers, and any taxes that apply to their earnings.",
    ],
  },
  {
    heading: "Reviews and content",
    paragraphs: [
      "Reviews must come from genuine purchases and describe your real experience. Abusive, fraudulent or incentivised reviews may be removed, and repeat abuse may lead to account restrictions. By posting a review you allow PixelMart to display it alongside the product.",
    ],
  },
  {
    heading: "Coupons, discounts and AI recommendations",
    paragraphs: [
      "Coupon codes are issued by sellers or PixelMart, may expire or have usage limits, and cannot be combined unless stated otherwise. AI recommendations are suggestions generated from your query and the public catalogue; they do not guarantee that a product fits your project, so please review product details before buying.",
    ],
  },
  {
    heading: "Prohibited conduct",
    paragraphs: [
      "You may not scrape or overload the platform, bypass download protections, upload malware, manipulate ratings or sales, or use PixelMart for unlawful purposes. Admins may block accounts that violate these rules.",
    ],
  },
  {
    heading: "Availability and liability",
    paragraphs: [
      "We work to keep PixelMart available and your library accessible, but the service is provided “as is” without guarantees of uninterrupted operation. To the extent permitted by law, PixelMart is not liable for indirect losses arising from products sold by third-party sellers; your statutory consumer rights are unaffected.",
    ],
  },
  {
    heading: "Changes to these terms",
    paragraphs: [
      "We may update these terms as the marketplace evolves. Material changes will be reflected on this page with a revised date, and continued use of PixelMart means you accept the updated terms.",
    ],
  },
];

export default function TermsPage() {
  return (
    <section className="container-x py-14 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-violet shadow-sm ring-1 ring-ink/[0.06]">
          <FileText className="h-3.5 w-3.5 text-coral" /> Terms &amp; Conditions
        </span>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">The rules of the marketplace</h1>
        <p className="mt-4 text-sm font-semibold text-slate-500">Last updated: December 2026</p>
        <p className="mt-5 text-base leading-7 text-slate-600">
          These terms govern buying and selling on PixelMart. Please read them before opening a store or completing a purchase.
        </p>

        <div className="card mt-10 space-y-9 p-7 sm:p-10">
          {SECTIONS.map((section, index) => (
            <article key={section.heading}>
              <h2 className="text-lg font-extrabold text-ink">
                {index + 1}. {section.heading}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 32)} className="mt-2.5 text-sm leading-6 text-slate-600">
                  {paragraph}
                </p>
              ))}
            </article>
          ))}
        </div>

        <p className="mt-8 text-center text-sm font-semibold text-slate-500">
          Questions about these terms?{" "}
          <Link href="/contact" className="font-extrabold text-violet hover:underline">
            Contact us
          </Link>{" "}
          or read our{" "}
          <Link href="/privacy" className="font-extrabold text-violet hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
