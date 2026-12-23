"use client";
import { PrimaryButton } from "@/components/ui";
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return <section className="container-x py-20 text-center"><h1 className="text-3xl font-extrabold">Something went wrong</h1><p className="mt-3 text-slate-500">{error.message}</p><PrimaryButton className="mt-6" onClick={reset}>Try again</PrimaryButton></section>;
}
