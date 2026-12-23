import { createAuthClient } from "better-auth/react";
import { AUTH_URL } from "./api";
import type { Role, SessionUser } from "./types";

export const authClient = createAuthClient({ baseURL: AUTH_URL });

export function useSessionUser(): { user: SessionUser | null; isPending: boolean; refetch: () => void } {
  const session = authClient.useSession();
  return {
    user: (session.data?.user as SessionUser | undefined) ?? null,
    isPending: session.isPending,
    refetch: () => void session.refetch(),
  };
}

export function dashboardPath(role?: Role): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/buyer";
}

export function safeRedirect(value: string | null, fallback: string): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}
