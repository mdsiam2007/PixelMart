import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "@/components/providers";
import { PublicShell } from "@/components/shell";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { ChatbotWidget } from "@/components/chatbot";
import { THEME_INIT_SCRIPT } from "@/components/theme";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "PixelMart — Digital Product Marketplace", template: "%s | PixelMart" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  description: "Discover UI kits, templates, source code, graphics and e-books from independent creators — ready to ship, designed to impress.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#faf7f1" />
        {/* Runs before first paint: applies the saved/system theme so the
            page never flashes light-then-dark (or the reverse). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <Providers>
          <PublicShell>{children}</PublicShell>
          <MobileBottomNav />
          <ChatbotWidget />
        </Providers>
      </body>
    </html>
  );
}
