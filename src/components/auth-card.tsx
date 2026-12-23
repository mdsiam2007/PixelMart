"use client";

import { useState, type ReactNode } from "react";
import { Download, Eye, EyeOff, LoaderCircle, ShieldCheck, Sparkles, Store } from "lucide-react";
import { toast } from "sonner";
import type { ZodError } from "zod";
import { authClient, dashboardPath, safeRedirect } from "@/lib/auth-client";
import type { AnyRecord, Role } from "@/lib/types";
import { inputClass } from "./ui";

/** Turn a ZodError into a { fieldName: firstMessage } map for inline errors. */
export function zodFieldErrors(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

/** Extract a readable message from a Better Auth `{ error }` result or a thrown value. */
export function authErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return "Something went wrong. Please try again.";
}

/**
 * After a successful sign-in/sign-up the cached session may not carry the
 * freshest role yet, so ask the server for the current session and route to
 * the requested redirect (when safe) or that role's dashboard.
 */
export async function resolvePostAuthRedirect(redirectParam: string | null): Promise<string> {
  let role: Role | undefined;
  try {
    const session = await authClient.getSession();
    role = (session.data?.user as AnyRecord | undefined)?.role as Role | undefined;
  } catch {
    role = undefined;
  }
  return safeRedirect(redirectParam, dashboardPath(role));
}

export function GoogleMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5L1.3 17.3C3.3 21.3 7.3 24 12 24Z" />
      <path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4L1.3 6.7C.5 8.3 0 10.1 0 12s.5 3.7 1.3 5.3l3.9-2.9Z" />
      <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.7l3.9 2.9c.9-2.8 3.6-4.9 6.8-4.9Z" />
    </svg>
  );
}

export function GithubMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M12 .297c-6.63 0-12 5.373-12 12c0 5.303 3.438 9.8 8.205 11.385c.6.113.82-.258.82-.577c0-.285-.01-1.04-.015-2.04c-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729c1.205.084 1.838 1.236 1.838 1.236c1.07 1.835 2.809 1.305 3.495.998c.108-.776.417-1.305.76-1.605c-2.665-.3-5.466-1.332-5.466-5.93c0-1.31.465-2.38 1.235-3.22c-.135-.303-.54-1.523.105-3.176c0 0 1.005-.322 3.3 1.23c.96-.267 1.98-.399 3-.405c1.02.006 2.04.138 3 .405c2.28-1.552 3.285-1.23 3.285-1.23c.645 1.653.24 2.873.12 3.176c.765.84 1.23 1.91 1.23 3.22c0 4.61-2.805 5.625-5.475 5.92c.42.36.81 1.096.81 2.22c0 1.606-.015 2.896-.015 3.286c0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

type SocialProvider = "google" | "github";

const socialProviders: Record<SocialProvider, { name: string; mark: ReactNode }> = {
  google: { name: "Google", mark: <GoogleMark /> },
  github: { name: "GitHub", mark: <GithubMark /> },
};

export function SocialButton({
  provider,
  redirectParam,
  label,
}: {
  provider: SocialProvider;
  redirectParam: string | null;
  label: string;
}) {
  const [busy, setBusy] = useState(false);
  const { name, mark } = socialProviders[provider];

  async function continueWithProvider() {
    setBusy(true);
    try {
      const intended = safeRedirect(redirectParam, "");
      const callbackURL = `${window.location.origin}/auth/callback${intended ? `?redirect=${encodeURIComponent(intended)}` : ""}`;
      const result = await authClient.signIn.social({ provider, callbackURL });
      if (result?.error) {
        const message = authErrorMessage(result.error);
        toast.error(
          /not (configured|enabled|found)|provider/i.test(message)
            ? `${name} sign-in is not configured yet. Please use your email and password instead.`
            : message,
        );
        setBusy(false);
      }
      // On success Better Auth redirects the browser to the provider, so keep
      // the button in its busy state until the page unloads.
    } catch {
      toast.error(`${name} sign-in is not available right now. Please use your email and password instead.`);
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={continueWithProvider} disabled={busy} className="btn-secondary w-full !py-3">
      {busy ? <LoaderCircle className="h-5 w-5 animate-spin text-violet" /> : mark}
      {busy ? `Connecting to ${name}…` : label}
    </button>
  );
}

export function GoogleButton({ redirectParam, label = "Continue with Google" }: { redirectParam: string | null; label?: string }) {
  return <SocialButton provider="google" redirectParam={redirectParam} label={label} />;
}

export function GithubButton({ redirectParam, label = "Continue with GitHub" }: { redirectParam: string | null; label?: string }) {
  return <SocialButton provider="github" redirectParam={redirectParam} label={label} />;
}

/** Google + GitHub social buttons: stacked on mobile, side by side from sm up. */
export function SocialButtons({ redirectParam, mode = "login" }: { redirectParam: string | null; mode?: "login" | "register" }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <GoogleButton redirectParam={redirectParam} label={mode === "register" ? "Sign up with Google" : "Continue with Google"} />
      <GithubButton redirectParam={redirectParam} label={mode === "register" ? "Sign up with GitHub" : "Continue with GitHub"} />
    </div>
  );
}

export function PasswordInput({
  value,
  onChange,
  autoComplete,
  placeholder = "••••••••",
  invalid,
}: {
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
  invalid?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative block">
      <input
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        className={`${inputClass} pr-11 ${invalid ? "border-red-300 focus:border-red-400 focus:ring-red-100" : ""}`}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-slate-400 transition hover:bg-cream hover:text-ink"
      >
        {visible ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
      </button>
    </span>
  );
}

const perks = [
  { icon: Download, title: "Instant downloads", text: "Your files are ready the moment payment is confirmed." },
  { icon: Store, title: "Creator marketplace", text: "Buy UI kits, templates and source code from independent sellers." },
  { icon: ShieldCheck, title: "Secure checkout", text: "Pay safely with Stripe or SSLCommerz — your details stay protected." },
];

export function AuthShell({
  eyebrow,
  title,
  message,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  message: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <section className="container-x py-10 sm:py-14">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-ink/[0.06] bg-white shadow-[0_24px_60px_rgba(22,20,43,0.1)] lg:grid-cols-[1fr_1.1fr]">
        <aside className="relative hidden overflow-hidden bg-ink p-10 text-white lg:block">
          <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet/40 blur-3xl" />
          <div aria-hidden className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-coral/30 blur-3xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/85">
              <Sparkles className="h-3.5 w-3.5 text-coral" /> PixelMart
            </span>
            <h2 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight">
              Digital products,
              <br />
              ready in <span className="text-coral">pixels</span>.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/65">
              One account for buying premium digital assets and selling your own creations to customers everywhere.
            </p>
            <ul className="mt-10 space-y-5">
              {perks.map((perk) => (
                <li key={perk.title} className="flex gap-3.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/10 text-coral">
                    <perk.icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block text-sm font-extrabold">{perk.title}</span>
                    <span className="mt-0.5 block text-sm leading-5 text-white/60">{perk.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="p-6 sm:p-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-coral">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{message}</p>
          <div className="mt-7">{children}</div>
          <div className="mt-7 border-t border-ink/[0.06] pt-5 text-center text-sm text-slate-500">{footer}</div>
        </div>
      </div>
    </section>
  );
}

export function AuthDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-slate-400">
      <span className="h-px flex-1 bg-ink/[0.08]" />
      or with email
      <span className="h-px flex-1 bg-ink/[0.08]" />
    </div>
  );
}
