"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { authClient, dashboardPath, useSessionUser } from "@/lib/auth-client";
import type { Role } from "@/lib/types";
import { ArrowLink, LoadingState } from "./ui";

export function Guard({ role, children }: { role?: Role; children: ReactNode }) {
  const { user, isPending } = useSessionUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isPending && !user) router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
  }, [isPending, pathname, router, user]);

  if (isPending) return <LoadingState label="Checking your session…" />;
  if (!user) return <LoadingState label="Redirecting to login…" />;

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
