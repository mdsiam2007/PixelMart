import type { PageMeta } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/$/, "");
export const AUTH_URL = (process.env.NEXT_PUBLIC_BETTER_AUTH_URL || "http://localhost:5000").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: PageMeta;
  message?: string;
}

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Public endpoints that need no session cookie. These load through the
 * same-origin /proxy-api rewrite (see next.config.ts) so a network or
 * browser extension that breaks cross-origin fetches to the API domain
 * cannot leave the homepage/explore skeletons spinning. Everything else —
 * auth, payments, orders, uploads, dashboards — always goes direct to the
 * API domain, where the Better Auth session cookie lives.
 */
function isPublicProxyPath(path: string, method: string): boolean {
  const pathname = path.split("?")[0];
  if (method === "GET") {
    // The buyer-only download lives under /products but needs the session.
    if (/^\/products\/[^/]+\/download$/.test(pathname)) return false;
    return (
      /^\/(products|categories|creators|sellers)(\/.*)?$/.test(pathname) ||
      pathname === "/reviews/featured"
    );
  }
  // Guest-safe AI endpoints; no state changes, so a fallback retry is safe.
  return pathname === "/ai/recommend" || pathname === "/ai/chat";
}

async function fetchOnce(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("timeout")), REQUEST_TIMEOUT_MS);
  const onCallerAbort = () => controller.abort(init.signal?.reason);
  if (init.signal) {
    if (init.signal.aborted) controller.abort(init.signal.reason);
    else init.signal.addEventListener("abort", onCallerAbort, { once: true });
  }
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      credentials: "include",
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener("abort", onCallerAbort);
  }
}

async function parseEnvelope<T>(response: Response): Promise<ApiEnvelope<T> | null> {
  return (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<{ data: T; meta?: PageMeta }> {
  const method = (init.method || "GET").toUpperCase();

  // Public data: same-origin proxy first, direct API as fallback. A real API
  // error envelope (e.g. product not found) is returned as-is; only network
  // failures, timeouts, non-envelope responses and gateway errors fall back.
  if (isPublicProxyPath(path, method)) {
    try {
      const proxied = await fetchOnce(`/proxy-api${path}`, init);
      const payload = await parseEnvelope<T>(proxied);
      if (proxied.ok && payload?.success) return { data: payload.data, meta: payload.meta };
      if (payload && proxied.status < 500) {
        throw new ApiError(payload.message || `Request failed (${proxied.status})`, proxied.status);
      }
      // Proxy/gateway trouble: fall through to the direct API below.
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (init.signal?.aborted) throw new ApiError("Request cancelled.", 0);
      // Network failure on the proxy path: fall through to the direct API.
    }
  }

  let response: Response | null = null;
  // A hung connection must never leave a skeleton spinning forever:
  // every request times out, and idempotent GETs retry once automatically.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await fetchOnce(`${API_URL}${path}`, init);
      break;
    } catch {
      if (init.signal?.aborted) throw new ApiError("Request cancelled.", 0);
      if (method === "GET" && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        continue;
      }
      throw new ApiError(
        "PixelMart server is taking too long to respond. Check your connection and try again.",
        0,
      );
    }
  }
  if (!response) throw new ApiError("PixelMart server is unreachable right now. Please try again shortly.", 0);

  const payload = await parseEnvelope<T>(response);
  if (!response.ok || !payload?.success) {
    throw new ApiError(payload?.message || `Request failed (${response.status})`, response.status);
  }
  return { data: payload.data, meta: payload.meta };
}

export async function apiData<T>(path: string, init: RequestInit = {}): Promise<T> {
  return (await api<T>(path, init)).data;
}

export function queryString(values: Record<string, string | number | undefined | null>): string {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  });
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
