"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, LoaderCircle, LogOut } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { authClient, dashboardPath, safeRedirect, useSessionUser } from "@/lib/auth-client";
import { Field, Input, LoadingState } from "@/components/ui";
import { AuthDivider, AuthShell, GoogleButton, PasswordInput, authErrorMessage, resolvePostAuthRedirect, zodFieldErrors } from "@/components/auth-card";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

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

  const registerHref = redirectParam ? `/register?redirect=${encodeURIComponent(redirectParam)}` : "/register";

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const parsed = loginSchema.safeParse({ email, password });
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
    }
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
      <GoogleButton redirectParam={redirectParam} />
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
