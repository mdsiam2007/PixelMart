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

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }, { protocol: "http", hostname: "**" }],
    dangerouslyAllowLocalIP: allowLocalImageIp,
    unoptimized: unoptimizedImages,
  },
};

export default nextConfig;
