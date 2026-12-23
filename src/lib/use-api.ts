"use client";

import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "./api";
import type { PageMeta, Role } from "./types";
import { useSessionUser } from "./auth-client";

interface ApiState<T> {
  key: string;
  data: T | null;
  meta?: PageMeta;
  error: string | null;
}

export function useApi<T>(
  path: string | null,
  options?: { keepPreviousData?: boolean; requireAuth?: boolean; requireRole?: Role | Role[] },
) {
  const { user, isPending: sessionPending, sessionTimedOut } = useSessionUser();
  // Auth-gated endpoints must never fire before the session resolves (or for
  // a guest / wrong role): the request would only bounce off the backend as
  // a console 401/403 while the route Guard is still redirecting.
  const roles = options?.requireRole ? [options.requireRole].flat() : null;
  const gated =
    Boolean(options?.requireAuth || roles) &&
    (sessionPending || !user || (roles !== null && !(user.role && roles.includes(user.role))));
  const effectivePath = gated ? null : path;
  const [nonce, setNonce] = useState(0);
  const key = `${effectivePath ?? ""}#${nonce}`;
  const [state, setState] = useState<ApiState<T>>({ key: "", data: null, error: null });

  const reload = useCallback(async () => {
    setNonce((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!effectivePath) return;
    let cancelled = false;
    api<T>(effectivePath)
      .then((result) => {
        if (!cancelled) setState({ key, data: result.data, meta: result.meta, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState({ key, data: null, error: errorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [key, effectivePath]);

  const setData = useCallback(
    (value: T | null | ((current: T | null) => T | null)) => {
      setState((current) => ({
        ...current,
        key,
        data: typeof value === "function" ? (value as (current: T | null) => T | null)(current.data) : value,
        error: null,
      }));
    },
    [key],
  );

  if (!effectivePath) return { data: null, meta: undefined, error: null, loading: gated && sessionPending && !sessionTimedOut, reload, setData };
  const current = state.key === key;
  // keepPreviousData: while a new path is loading, keep showing the previous
  // result (loading stays true) so realtime filters don't flash a skeleton.
  // Stale responses still can't land: the effect cleanup cancels them.
  const keep = Boolean(options?.keepPreviousData) && !current && state.data !== null && !state.error;
  return {
    data: current || keep ? state.data : null,
    meta: current || keep ? state.meta : undefined,
    error: current ? state.error : null,
    loading: !current,
    reload,
    setData,
  };
}
