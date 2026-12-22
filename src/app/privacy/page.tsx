import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How PixelMart collects, uses and protects your personal information.",
};

const SECTIONS: Array<{ heading: string; paragraphs: string[] }> = [
  {
    heading: "Information we collect",
    paragraphs: [
      "When you create a PixelMart account we collect your name, email address, profile image and account role (buyer, seller or admin). Sellers may additionally provide store details, a bio and verification information. When you buy or sell, we store order records, product listings, reviews, wishlist and comparison selections, and support messages.",
      "Payment details are processed by our payment providers (Stripe and SSLCommerz). PixelMart never receives or stores your full card number or mobile-banking credentials.",
    ],
  },
  {
    heading: "How we use your information",
    paragraphs: [
      "We use your information to operate the marketplace: authenticating your account, processing orders, delivering digital downloads, showing your public seller profile and reviews, preventing fraud and abuse, and sending essential service messages such as order confirmations and product update notices.",
      "AI recommendations are generated from the query you type and the public product catalogue. Your private account data is not sent to the AI provider.",
    ],
  },
  {
    heading: "What other users can see",
    paragraphs: [
      "Seller store names, bios, profile images, published products and verified badges are public. Buyer reviews display the reviewer's name and profile image. Your email address, order history, wishlist and earnings are never shown publicly.",
    ],
  },
  {
    heading: "Cookies and local storage",
    paragraphs: [
      "PixelMart uses a secure session cookie to keep you logged in. Your cart and product comparison selections are stored locally in your browser so they survive page reloads; they are not used for advertising or cross-site tracking.",
    ],
  },
  {
    heading: "Sharing and third parties",
    paragraphs: [
      "We share data only with the service providers needed to run PixelMart — payment gateways, hosting and database providers, and the AI provider for recommendation queries — and only to the extent required for those services. We do not sell personal information.",
    ],
  },
  {
    heading: "Data retention and security",
    paragraphs: [
      "Account and order records are kept while your account is active and as required for accounting and dispute resolution. Passwords are hashed by our authentication system, product files are stored privately and delivered through authenticated downloads, and access to admin tools is restricted by role.",
    ],
  },
  {
    heading: "Your choices",
    paragraphs: [
      "You can update your profile information from your dashboard at any time. To request a copy of your data, correct inaccurate information, or delete your account, contact us through the contact page or at support@pixelmart.example. Deleting an account removes your profile; anonymised order records may be retained where legally required.",
    ],
  },
  {
    heading: "Changes to this policy",
    paragraphs: [
      "If we make material changes to this policy, we will update this page and revise the date below. Continued use of PixelMart after a change means you accept the updated policy.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <section className="container-x py-14 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-violet shadow-sm ring-1 ring-ink/[0.06]">
          <ShieldCheck className="h-3.5 w-3.5 text-coral" /> Privacy Policy
        </span>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Your data, handled with care</h1>
        <p className="mt-4 text-sm font-semibold text-slate-500">Last updated: December 2026</p>
        <p className="mt-5 text-base leading-7 text-slate-600">
          This policy explains what information PixelMart collects, why we collect it, and the choices you have. It applies to the
          PixelMart marketplace website and dashboards.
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
          Questions about privacy?{" "}
          <Link href="/contact" className="font-extrabold text-violet hover:underline">
            Contact us
          </Link>{" "}
          or read our{" "}
          <Link href="/terms" className="font-extrabold text-violet hover:underline">
            Terms &amp; Conditions
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
