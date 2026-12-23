"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { authClient, dashboardPath, refreshSession, useSessionUser } from "@/lib/auth-client";
import type { Role } from "@/lib/types";
import { ArrowLink, LoadingState } from "./ui";

export function Guard({ role, children }: { role?: Role; children: ReactNode }) {
  const { user, isPending, sessionTimedOut, refetch } = useSessionUser();
  const router = useRouter();
  const pathname = usePathname();
  // The session cookie cache can hold a stale role/status for up to 5
  // minutes (e.g. right after an admin approves a seller application).
  // Before declaring Unauthorized/blocked, do ONE fresh DB session check
  // per route+role+user so newly approved sellers get in without logout.
  const [freshCheckedKey, setFreshCheckedKey] = useState<string | null>(null);
  const freshCheckInFlight = useRef<string | null>(null);

  const mismatch = Boolean(user && ((role && user.role !== role) || user.status === "blocked"));
  const checkKey = user ? `${pathname}|${role ?? ""}|${user.id}|${user.role}|${user.status ?? ""}` : null;
  const needsFreshCheck = mismatch && checkKey !== null && freshCheckedKey !== checkKey;

  useEffect(() => {
    if (!isPending && !user) router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
  }, [isPending, pathname, router, user]);

  useEffect(() => {
    if (!needsFreshCheck || !checkKey || freshCheckInFlight.current === checkKey) return;
    freshCheckInFlight.current = checkKey;
    void refreshSession()
      .catch(() => null)
      .finally(() => {
        freshCheckInFlight.current = null;
        setFreshCheckedKey(checkKey);
      });
  }, [checkKey, needsFreshCheck]);

  if (isPending && sessionTimedOut) {
    return (
      <div className="container-x py-20">
        <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-xl">
          <ShieldAlert className="mx-auto h-12 w-12 text-coral" />
          <h1 className="mt-4 text-2xl font-extrabold">Connection is taking too long</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">We could not confirm your session yet. Check your connection, then try again — you have not been signed out.</p>
          <button className="btn-primary mt-6" onClick={() => { refetch(); window.location.reload(); }}>Try Again</button>
        </div>
      </div>
    );
  }
  if (isPending) return <LoadingState label="Checking your session…" />;
  if (!user) return <LoadingState label="Redirecting to login…" />;
  if (needsFreshCheck) return <LoadingState label="Refreshing your account access…" />;

  if (user.status === "blocked") {
    return (
      <div className="container-x py-20">
        <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-xl">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
          <h1 className="mt-4 text-2xl font-extrabold">Your account is blocked</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">An admin has suspended this account. Purchasing, selling and dashboard access are unavailable until it is unblocked.</p>
          <button className="btn-primary mt-6" onClick={async () => { await authClient.signOut(); router.push("/"); }}>Sign out</button>
        </div>
      </div>
    );
  }

  if (role && user.role !== role) {
    return (
      <div className="container-x py-20">
        <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-xl">
          <ShieldAlert className="mx-auto h-12 w-12 text-coral" />
          <h1 className="mt-4 text-2xl font-extrabold">Unauthorized</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">This area is reserved for {role} accounts. Your account role is {user.role || "buyer"}.</p>
          <div className="mt-6 flex justify-center"><ArrowLink href={dashboardPath(user.role)}>Go to my dashboard</ArrowLink></div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
