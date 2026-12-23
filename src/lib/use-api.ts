"use client";

import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "./api";
import type { PageMeta } from "./types";

interface ApiState<T> {
  key: string;
  data: T | null;
  meta?: PageMeta;
  error: string | null;
}

export function useApi<T>(path: string | null, options?: { keepPreviousData?: boolean }) {
  const [nonce, setNonce] = useState(0);
  const key = `${path ?? ""}#${nonce}`;
  const [state, setState] = useState<ApiState<T>>({ key: "", data: null, error: null });

  const reload = useCallback(async () => {
    setNonce((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    api<T>(path)
      .then((result) => {
        if (!cancelled) setState({ key, data: result.data, meta: result.meta, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState({ key, data: null, error: errorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [key, path]);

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

  if (!path) return { data: null, meta: undefined, error: null, loading: false, reload, setData };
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
