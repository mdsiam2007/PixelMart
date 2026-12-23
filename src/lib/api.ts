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

async function fetchOnce(path: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("timeout")), REQUEST_TIMEOUT_MS);
  const onCallerAbort = () => controller.abort(init.signal?.reason);
  if (init.signal) {
    if (init.signal.aborted) controller.abort(init.signal.reason);
    else init.signal.addEventListener("abort", onCallerAbort, { once: true });
  }
  try {
    return await fetch(`${API_URL}${path}`, {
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

export async function api<T>(path: string, init: RequestInit = {}): Promise<{ data: T; meta?: PageMeta }> {
  const method = (init.method || "GET").toUpperCase();
  let response: Response | null = null;
  // A hung connection must never leave a skeleton spinning forever:
  // every request times out, and idempotent GETs retry once automatically.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await fetchOnce(path, init);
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

  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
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
