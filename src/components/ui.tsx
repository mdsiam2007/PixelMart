"use client";

import Link from "next/link";
import { ArrowRight, Inbox, LoaderCircle, Star } from "lucide-react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import clsx from "clsx";

/**
 * Pixel-grid logo. `tone="light"` is for always-dark surfaces (the footer):
 * the top-left pixel switches from ink to lavender so it does not blend
 * into the dark background, and the wordmark turns white. On regular
 * surfaces the ink pixel flips to lavender in dark mode via the
 * .logo-pixel-ink rule in globals.css.
 */
export function Logo({ compact = false, tone = "dark" }: { compact?: boolean; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <Link
      href="/"
      className={clsx(
        "inline-flex items-center gap-2.5 font-extrabold tracking-tight",
        light ? "text-white" : "text-ink",
      )}
      aria-label="PixelMart home"
    >
      <span className="grid h-9 w-9 grid-cols-2 gap-[3px]" aria-hidden>
        <span className={clsx("rounded-[4px]", light ? "bg-[#b9a8ff]" : "logo-pixel-ink")} />
        <span className="rounded-[4px] bg-coral" />
        <span className="logo-pixel-white rounded-[4px] ring-1 ring-ink/15" />
        <span className="rounded-[4px] bg-violet" />
      </span>
      {!compact && <span className="text-[22px]">PixelMart</span>}
    </Link>
  );
}

export function PrimaryButton({ className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={clsx("btn-primary", className)} {...props}>
      {children}
    </button>
  );
}

export function SecondaryButton({ className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={clsx("btn-secondary", className)} {...props}>
      {children}
    </button>
  );
}

export function ArrowLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={clsx("btn-primary", className)}>
      {children} <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

export function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-bold text-ink">{label}</span>
      {children}
      {hint && !error && <span className="block text-xs text-slate-500">{hint}</span>}
      {error && <span className="block text-xs font-semibold text-red-600">{error}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-ink/10 bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:border-violet focus:ring-4 focus:ring-violet/10 disabled:opacity-60";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={clsx(inputClass, props.className)} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={clsx(inputClass, "min-h-28", props.className)} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={clsx(inputClass, props.className)} />;
}

export function Badge({ children, tone = "violet" }: { children: ReactNode; tone?: "violet" | "coral" | "green" | "amber" | "slate" | "red" }) {
  const tones = {
    violet: "bg-violet/10 text-violet",
    coral: "bg-coral/10 text-[#c2410c]",
    green: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-800",
    slate: "bg-slate-100 text-slate-600",
    red: "bg-red-100 text-red-700",
  };
  return <span className={clsx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide", tones[tone])}>{children}</span>;
}

export function statusTone(status?: string): "green" | "amber" | "red" | "slate" | "violet" {
  if (["approved", "paid", "active", "completed"].includes(status || "")) return "green";
  if (["pending"].includes(status || "")) return "amber";
  if (["rejected", "failed", "blocked", "cancelled"].includes(status || "")) return "red";
  return "slate";
}

export function Stars({ rating = 0, count }: { rating?: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-bold text-ink">
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
      {rating ? rating.toFixed(1) : "New"}
      {count !== undefined && <span className="font-medium text-slate-500">({count})</span>}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-2xl bg-ink/[0.07]", className)} />;
}

export function LoadingState({ label = "Loading PixelMart…" }: { label?: string }) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-slate-500">
      <LoaderCircle className="h-8 w-8 animate-spin text-violet" />
      <p className="text-sm font-semibold">{label}</p>
    </div>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-ink/15 bg-white/70 px-6 py-14 text-center">
      <Inbox className="mx-auto h-10 w-10 text-violet" />
      <h3 className="mt-4 text-lg font-extrabold text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{message}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, message, action }: { eyebrow?: string; title: string; message?: string; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-coral">{eyebrow}</p>}
        <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h2>
        {message && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{message}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, note, icon }: { label: string; value: ReactNode; note?: string; icon?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-ink/[0.06] bg-white p-5 shadow-[0_12px_35px_rgba(22,20,43,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{label}</p>
        {icon && <span className="rounded-xl bg-violet/10 p-2 text-violet">{icon}</span>}
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-ink">{value}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-ink/[0.06] bg-white shadow-[0_12px_35px_rgba(22,20,43,0.05)]">
      <table className="min-w-[760px] w-full text-left text-sm">{children}</table>
    </div>
  );
}

export const thClass = "border-b border-ink/[0.06] bg-cream/70 px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500";
export const tdClass = "border-b border-ink/[0.05] px-4 py-3.5 align-middle text-slate-600";
