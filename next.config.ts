import type { NextConfig } from "next";

// Sellers may host product thumbnails/avatars on any public https (or http)
// host, so every hostname is allowed through the image optimizer.
// Next.js still blocks hosts that resolve to a private IP (SSRF guard) and
// answers 400 "url parameter is not allowed". Some local/dev networks resolve
// public CDNs to private benchmark-range IPs (e.g. 198.18.0.0/15), which
// breaks every remote image there. Set ALLOW_LOCAL_IMAGE_IP=true only in
// such a trusted local environment; leave it unset in production.
const allowLocalImageIp = process.env.ALLOW_LOCAL_IMAGE_IP === "true";
// In such a network the optimizer also cannot fetch the upstream image
// itself (it connects to the private IP directly and TLS fails), so local
// runs there may bypass the optimizer entirely and let the browser load
// seller-hosted images directly. Production keeps the optimizer on.
const unoptimizedImages = process.env.NEXT_IMAGE_UNOPTIMIZED === "true";

// Same-origin proxy for PUBLIC data only. Some networks/extensions block or
// break cross-origin fetches to the API domain, which left the homepage
// skeletons spinning even though the API was healthy. Public endpoints
// (products, categories, creators, seller profiles, featured reviews, AI
// recommend/chat) need no session cookie, so the browser can load them
// through this origin instead; src/lib/api.ts falls back to the direct API
// URL if the proxy path fails.
//
// Auth, payments, orders, uploads and every authenticated endpoint are
// deliberately NOT proxied: the Better Auth session cookie lives on the API
// domain, and OAuth state cookies/callbacks are registered against it, so
// proxying those would break login. They keep using the direct API URL.
const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/$/, "");
const publicProxyPrefixes = ["products", "categories", "creators", "sellers"];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }, { protocol: "http", hostname: "**" }],
    dangerouslyAllowLocalIP: allowLocalImageIp,
    unoptimized: unoptimizedImages,
  },
  async rewrites() {
    return [
      ...publicProxyPrefixes.map((prefix) => ({
        source: `/proxy-api/${prefix}/:path*`,
        destination: `${apiBase}/${prefix}/:path*`,
      })),
      { source: "/proxy-api/reviews/featured", destination: `${apiBase}/reviews/featured` },
      { source: "/proxy-api/ai/recommend", destination: `${apiBase}/ai/recommend` },
      { source: "/proxy-api/ai/chat", destination: `${apiBase}/ai/chat` },
    ];
  },
};

export default nextConfig;
