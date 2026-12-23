"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronDown, LoaderCircle, LogOut, MousePointerClick } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { authClient, dashboardPath, safeRedirect, useSessionUser } from "@/lib/auth-client";
import { Field, Input, LoadingState } from "@/components/ui";
import { AuthDivider, AuthShell, SocialButtons, PasswordInput, authErrorMessage, resolvePostAuthRedirect, zodFieldErrors } from "@/components/auth-card";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const demoAccounts = [
  { role: "Admin", email: "admin@pixelmart.com", password: "Admin123", chipClass: "bg-ink text-white" },
  { role: "Seller", email: "seller1@pixelmart.com", password: "Seller123", chipClass: "bg-violet/10 text-violet" },
  { role: "Buyer", email: "buyer1@pixelmart.com", password: "Buyer123", chipClass: "bg-coral/10 text-[#c2410c]" },
] as const;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const { user, isPending, refetch } = useSessionUser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoLoggingIn, setDemoLoggingIn] = useState<string | null>(null);

  const registerHref = redirectParam ? `/register?redirect=${encodeURIComponent(redirectParam)}` : "/register";

  async function performLogin(loginEmail: string, loginPassword: string) {
    setFormError(null);
    const parsed = loginSchema.safeParse({ email: loginEmail, password: loginPassword });
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const result = await authClient.signIn.email({ email: parsed.data.email, password: parsed.data.password });
      if (result?.error) {
        const message = authErrorMessage(result.error);
        setFormError(message);
        toast.error(message);
        return;
      }
      toast.success("Welcome back to PixelMart");
      const destination = await resolvePostAuthRedirect(redirectParam);
      refetch();
      router.replace(destination);
      router.refresh();
    } catch (error) {
      const message = authErrorMessage(error);
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
      setDemoLoggingIn(null);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void performLogin(email, password);
  }

  /** Demo "Use" fills the form and logs in immediately — no extra Log in tap. */
  function loginWithDemoAccount(account: (typeof demoAccounts)[number]) {
    if (submitting) return;
    setEmail(account.email);
    setPassword(account.password);
    setErrors({});
    setFormError(null);
    setDemoLoggingIn(account.role);
    void performLogin(account.email, account.password);
  }

  async function switchAccount() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      refetch();
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  if (isPending) {
    return (
      <section className="container-x py-14">
        <LoadingState label="Checking your session…" />
      </section>
    );
  }

  if (user) {
    const destination = safeRedirect(redirectParam, dashboardPath(user.role));
    return (
      <AuthShell
        eyebrow="Already signed in"
        title={`Welcome back, ${user.name.split(" ")[0] || "there"}`}
        message={`You are signed in as ${user.email}. Continue where you left off, or switch to a different account.`}
        footer={
          <>
            New to PixelMart?{" "}
            <Link href={registerHref} className="font-extrabold text-violet hover:underline">
              Create an account
            </Link>
          </>
        }
      >
        <div className="space-y-3">
          <Link href={destination} className="btn-primary w-full !py-3">
            Continue <ArrowRight className="h-4 w-4" />
          </Link>
          <button type="button" onClick={switchAccount} disabled={signingOut} className="btn-secondary w-full !py-3">
            {signingOut ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            Sign out &amp; use another account
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Log in to PixelMart"
      message="Access your purchases, downloads, wishlist and seller tools with one account."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href={registerHref} className="font-extrabold text-violet hover:underline">
            Register free
          </Link>
        </>
      }
    >
      <SocialButtons redirectParam={redirectParam} />
      <AuthDivider />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {formError}
          </p>
        )}
        <Field label="Email address" error={errors.email}>
          <Input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email) || undefined}
          />
        </Field>
        <Field label="Password" error={errors.password}>
          <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" invalid={Boolean(errors.password)} />
        </Field>
        <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
          {submitting ? <LoaderCircle className="h-5 w-5 animate-spin" /> : null}
          {submitting ? "Logging in…" : "Log in"}
          {!submitting && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>

      <section aria-labelledby="demo-credentials-heading" className="mt-6 rounded-3xl border border-ink/[0.06] bg-cream/70">
        <button
          type="button"
          onClick={() => setDemoOpen((open) => !open)}
          aria-expanded={demoOpen}
          aria-controls="demo-credentials-panel"
          className="flex w-full items-center gap-2.5 rounded-3xl p-4 text-left transition hover:bg-cream focus:outline-none focus:ring-4 focus:ring-violet/15 sm:p-5"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-violet shadow-sm ring-1 ring-ink/[0.06]">
            <MousePointerClick className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span id="demo-credentials-heading" className="block text-sm font-extrabold text-ink">
              Demo Login Credentials
            </span>
            <span className="mt-0.5 block text-xs leading-5 text-slate-500">
              {demoOpen ? "Tap Use on a role to log in instantly." : "Tap to show demo accounts for Admin, Seller and Buyer."}
            </span>
          </span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-300 ${demoOpen ? "rotate-180" : ""}`} aria-hidden />
        </button>
        <div
          id="demo-credentials-panel"
          className="grid transition-[grid-template-rows,opacity] duration-300 ease-out"
          style={{ gridTemplateRows: demoOpen ? "1fr" : "0fr", opacity: demoOpen ? 1 : 0 }}
          aria-hidden={!demoOpen}
          inert={!demoOpen}
        >
          <div className="min-h-0 overflow-hidden">
            <ul className="space-y-2.5 px-4 pb-4 sm:px-5 sm:pb-5">
          {demoAccounts.map((account) => (
            <li
              key={account.role}
              className="flex flex-col gap-3 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-ink/[0.05] min-[420px]:flex-row min-[420px]:items-center"
            >
              <div className="min-w-0 flex-1">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide ${account.chipClass}`}>
                  {account.role}
                </span>
                <p className="mt-2 break-all font-mono text-[13px] font-semibold leading-5 text-ink">{account.email}</p>
                <p className="break-all font-mono text-[13px] leading-5 text-slate-500">{account.password}</p>
              </div>
              <button
                type="button"
                onClick={() => loginWithDemoAccount(account)}
                disabled={submitting}
                aria-label={`Log in as ${account.role} demo account`}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-violet px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(108,76,241,0.28)] transition hover:-translate-y-0.5 hover:bg-violet/90 focus:outline-none focus:ring-4 focus:ring-violet/20 disabled:pointer-events-none disabled:opacity-60"
              >
                {demoLoggingIn === account.role ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                {demoLoggingIn === account.role ? "Logging in…" : "Use"}
              </button>
            </li>
          ))}
            </ul>
          </div>
        </div>
      </section>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <section className="container-x py-14">
          <LoadingState label="Loading login…" />
        </section>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
