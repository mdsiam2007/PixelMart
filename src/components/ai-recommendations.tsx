"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { LoaderCircle, Sparkles, WandSparkles } from "lucide-react";
import { z } from "zod";
import { apiData, ApiError, errorMessage } from "@/lib/api";
import type { Product } from "@/lib/types";
import { ProductCard } from "./product-card";
import { EmptyState, Skeleton } from "./ui";

const querySchema = z.object({
  query: z
    .string()
    .trim()
    .min(3, "Tell us a little more — at least 3 characters.")
    .max(300, "Keep it under 300 characters."),
  limit: z.number().int().min(1).max(8),
});

interface AiResult {
  summary: string;
  recommendations: Array<{ product: Product; reason: string }>;
}

const EXAMPLES = [
  "A modern dashboard UI kit for a SaaS product",
  "Notion templates for freelancers",
  "Icons and illustrations for a mobile app",
  "An e-book to learn product design",
];

export function AiRecommendations() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<AiResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function recommend(rawQuery: string) {
    const parsed = querySchema.safeParse({ query: rawQuery, limit: 4 });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Please describe what you are looking for.");
      return;
    }
    setFieldError(null);
    setError(null);
    setLoading(true);
    try {
      const data = await apiData<AiResult>("/ai/recommend", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setResult({
        summary: data?.summary ?? "",
        recommendations: Array.isArray(data?.recommendations) ? data.recommendations : [],
      });
    } catch (err) {
      setResult(null);
      if (err instanceof ApiError && err.status === 503) {
        setError("AI recommendations are not configured on the server yet. You can still browse everything on the Explore page.");
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void recommend(query);
  }

  return (
    <div className="overflow-hidden rounded-[2rem] bg-ink px-6 py-10 text-white shadow-[0_24px_60px_rgba(22,20,43,0.28)] sm:px-10 sm:py-12">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-white/85">
          <Sparkles className="h-3.5 w-3.5 text-coral" /> AI Recommendations
        </span>
        <h2 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Describe it. We&apos;ll find the right asset.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/65">
          Tell PixelMart what you are building and our AI will match you with products from real creators in the marketplace.
        </p>

        <form
          onSubmit={onSubmit}
          className="mt-7 flex w-full items-center gap-2 rounded-full bg-white p-1.5 shadow-lg focus-within:ring-4 focus-within:ring-violet/30"
        >
          <WandSparkles className="ml-2.5 h-5 w-5 shrink-0 text-violet" aria-hidden />
          <label className="sr-only" htmlFor="ai-query">
            Describe what you need
          </label>
          <input
            id="ai-query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. A clean portfolio template for a photographer…"
            className="min-w-0 flex-1 bg-transparent text-sm font-medium text-ink outline-none placeholder:text-slate-400 sm:text-[15px]"
          />
          <button type="submit" disabled={loading} className="btn-primary shrink-0 !px-5 sm:!px-7">
            {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? "Thinking…" : "Get Picks"}
          </button>
        </form>
        {fieldError && <p className="mt-3 text-sm font-semibold text-coral">{fieldError}</p>}

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              disabled={loading}
              onClick={() => {
                setQuery(example);
                void recommend(example);
              }}
              className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-bold text-white/80 transition hover:border-coral/60 hover:text-white disabled:opacity-50"
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="mx-auto mt-10 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading AI recommendations">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="aspect-[16/10] !bg-white/10" />
              <Skeleton className="h-4 !bg-white/10" />
              <Skeleton className="h-4 w-2/3 !bg-white/10" />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="mx-auto mt-10 max-w-2xl">
          <EmptyState
            title="AI picks are unavailable right now"
            message={error}
            action={
              <a href="/explore" className="btn-primary">
                Explore Products Instead
              </a>
            }
          />
        </div>
      )}

      {!loading && result && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mt-10">
          {result.summary && (
            <p className="mx-auto max-w-3xl rounded-2xl bg-white/[0.07] px-5 py-4 text-center text-sm leading-6 text-white/85">
              {result.summary}
            </p>
          )}
          {result.recommendations.length > 0 ? (
            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {result.recommendations.map(({ product, reason }) => (
                <div key={product.id} className="flex flex-col gap-3">
                  <ProductCard product={product} />
                  {reason && (
                    <p className="rounded-2xl bg-white/[0.07] px-4 py-3 text-[13px] leading-5 text-white/75">
                      <span className="font-extrabold text-coral">Why this pick: </span>
                      {reason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mx-auto mt-7 max-w-2xl">
              <EmptyState
                title="No strong matches yet"
                message="Try describing your project differently, or browse the full marketplace to see everything creators have published."
                action={
                  <a href="/explore" className="btn-primary">
                    Explore Products
                  </a>
                }
              />
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
