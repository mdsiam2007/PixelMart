"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import clsx from "clsx";

export function SearchBar({
  initialValue = "",
  className,
  placeholder = "Search UI kits, templates, source code, e-books…",
  autoFocus = false,
}: {
  initialValue?: string;
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const [prevInitial, setPrevInitial] = useState(initialValue);
  if (prevInitial !== initialValue) {
    setPrevInitial(initialValue);
    setValue(initialValue);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = value.trim();
    router.push(query ? `/explore?search=${encodeURIComponent(query)}` : "/explore");
  }

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className={clsx(
        "flex w-full items-center gap-2 rounded-full border border-ink/[0.08] bg-white p-1.5 shadow-[0_16px_40px_rgba(22,20,43,0.10)] focus-within:border-violet/50 focus-within:ring-4 focus-within:ring-violet/10",
        className,
      )}
    >
      <Search className="ml-2.5 h-5 w-5 shrink-0 text-slate-400" aria-hidden />
      <label className="sr-only" htmlFor="pixelmart-search">
        Search products
      </label>
      <input
        id="pixelmart-search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="min-w-0 flex-1 bg-transparent text-sm font-medium text-ink outline-none placeholder:text-slate-400 sm:text-[15px]"
      />
      <button type="submit" className="btn-primary shrink-0 !px-5 sm:!px-7">
        Search
      </button>
    </form>
  );
}
