import { useEffect, useState } from "react";
import { createAuthClient } from "better-auth/react";
import { AUTH_URL } from "./api";
import type { Role, SessionUser } from "./types";

export const authClient = createAuthClient({ baseURL: AUTH_URL });

export function useSessionUser(): {
  user: SessionUser | null;
  isPending: boolean;
  sessionTimedOut: boolean;
  refetch: () => void;
} {
  const session = authClient.useSession();
  // Better Auth's session fetch has no timeout: on a hung phone connection
  // isPending can stay true forever (grey skeleton pill in the drawer,
  // endless "Checking your session"). After 8s we flag a timeout so the UI
  // can offer Login / Retry instead of waiting indefinitely. The real
  // session may still resolve later and will then take over normally.
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    if (!session.isPending) {
      // Reset for the next pending cycle; derived value below already
      // hides the flag while not pending.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTimedOut(false);
      return;
    }
    const timer = setTimeout(() => setTimedOut(true), 8_000);
    return () => clearTimeout(timer);
  }, [session.isPending]);
  const sessionTimedOut = session.isPending && timedOut;
  return {
    user: (session.data?.user as SessionUser | undefined) ?? null,
    isPending: session.isPending,
    sessionTimedOut,
    refetch: () => void session.refetch(),
  };
}

interface SessionAtomValue {
  data: { user?: SessionUser } | null;
  refetch: (queryParams?: { query?: { disableCookieCache?: boolean } }) => Promise<void>;
}

/**
 * Force a fresh session read from the database, bypassing Better Auth's
 * 5-minute signed cookie cache, and push the result into the useSession
 * store so every consumer re-renders. Needed after an admin approves a
 * seller application (or changes a role/block status): without this the
 * cached cookie keeps the old role and the user must log out and back in.
 * Returns the fresh user (or null when signed out / on failure).
 */
export async function refreshSession(): Promise<SessionUser | null> {
  const atom = (authClient.$store.atoms as Record<string, { get: () => SessionAtomValue }>).session;
  if (!atom) return null;
  await atom.get().refetch({ query: { disableCookieCache: true } });
  return atom.get().data?.user ?? null;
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
