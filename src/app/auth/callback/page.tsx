"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { dashboardPath, safeRedirect, useSessionUser } from "@/lib/auth-client";
import { LoadingState } from "@/components/ui";

function CallbackContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, isPending } = useSessionUser();

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    router.replace(safeRedirect(params.get("redirect"), dashboardPath(user.role)));
  }, [isPending, params, router, user]);

  return <div className="container-x py-20"><LoadingState label="Finishing sign in…" /></div>;
}

export default function AuthCallbackPage() {
  return <Suspense fallback={<div className="container-x py-20"><LoadingState /></div>}><CallbackContent /></Suspense>;
}
