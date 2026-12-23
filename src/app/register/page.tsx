"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, ImagePlus, LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { authClient, dashboardPath, safeRedirect, useSessionUser } from "@/lib/auth-client";
import { Field, Input, LoadingState } from "@/components/ui";
import { uploadImageFile, validateImageFile } from "@/components/image-upload";
import { apiData } from "@/lib/api";
import { AuthDivider, AuthShell, GoogleButton, PasswordInput, authErrorMessage, resolvePostAuthRedirect, zodFieldErrors } from "@/components/auth-card";

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
    email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
    profileImage: z
      .string()
      .trim()
      .refine((value) => value === "" || /^https?:\/\/\S+$/i.test(value), "Enter a valid image URL starting with http:// or https://"),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .regex(/[A-Z]/, "Password must include an uppercase letter")
      .regex(/[a-z]/, "Password must include a lowercase letter"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const { user, isPending, refetch } = useSessionUser();
  const [values, setValues] = useState({ name: "", email: "", profileImage: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // A picked photo file is uploaded only after the account exists, because
  // the upload endpoint requires a logged-in session (key stays backend-only).
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  function pickPhoto(file: File | undefined) {
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      toast.error(invalid);
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setValues((current) => ({ ...current, profileImage: "" }));
    setErrors((current) => ({ ...current, profileImage: "" }));
  }

  function clearPhoto() {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (photoInputRef.current) photoInputRef.current.value = "";
  }

  const loginHref = redirectParam ? `/login?redirect=${encodeURIComponent(redirectParam)}` : "/login";
  const set = (key: keyof typeof values) => (value: string) => setValues((current) => ({ ...current, [key]: value }));

  const passwordChecks = [
    { label: "At least 6 characters", ok: values.password.length >= 6 },
    { label: "One uppercase letter", ok: /[A-Z]/.test(values.password) },
    { label: "One lowercase letter", ok: /[a-z]/.test(values.password) },
  ];

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const result = await authClient.signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        ...(parsed.data.profileImage ? { image: parsed.data.profileImage } : {}),
      });
      if (result?.error) {
        const message = authErrorMessage(result.error);
        setFormError(message);
        toast.error(message);
        return;
      }
      toast.success("Account created — welcome to PixelMart!");
      if (photoFile) {
        // Best effort: a failed photo upload must never undo registration.
        try {
          const uploaded = await uploadImageFile(photoFile);
          await apiData("/buyer/profile", {
            method: "PATCH",
            body: JSON.stringify({ profileImage: uploaded.url }),
          });
        } catch {
          toast.error("Your account is ready, but the photo could not be uploaded. You can add it from your profile.");
        }
      }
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

  if (isPending) {
    return (
      <section className="container-x py-14">
        <LoadingState label="Checking your session…" />
      </section>
    );
  }

  if (user) {
    return (
      <AuthShell
        eyebrow="Already signed in"
        title="You already have an account"
        message={`You are signed in as ${user.email}. Head to your dashboard to keep shopping or selling.`}
        footer={
          <>
            Want a different account?{" "}
            <Link href={loginHref} className="font-extrabold text-violet hover:underline">
              Switch account
            </Link>
          </>
        }
      >
        <Link href={safeRedirect(redirectParam, dashboardPath(user.role))} className="btn-primary w-full !py-3">
          Go to my dashboard <ArrowRight className="h-4 w-4" />
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Join PixelMart"
      title="Create your account"
      message="Register as a buyer to purchase digital products. You can apply to become a seller anytime after joining."
      footer={
        <>
          Already have an account?{" "}
          <Link href={loginHref} className="font-extrabold text-violet hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <GoogleButton redirectParam={redirectParam} label="Sign up with Google" />
      <AuthDivider />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {formError}
          </p>
        )}
        <Field label="Full name" error={errors.name}>
          <Input
            value={values.name}
            onChange={(event) => set("name")(event.target.value)}
            autoComplete="name"
            placeholder="Your name"
            aria-invalid={Boolean(errors.name) || undefined}
          />
        </Field>
        <Field label="Email address" error={errors.email}>
          <Input
            type="email"
            value={values.email}
            onChange={(event) => set("email")(event.target.value)}
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email) || undefined}
          />
        </Field>
        <Field
          label="Profile photo (optional)"
          error={errors.profileImage}
          hint="Upload a photo or paste a link — or leave it blank and add one later."
        >
          <span className="flex items-start gap-3">
            <span className="min-w-0 flex-1 space-y-2">
              <Input
                type="url"
                value={values.profileImage}
                onChange={(event) => {
                  clearPhoto();
                  set("profileImage")(event.target.value);
                }}
                autoComplete="photo"
                placeholder="https://example.com/photo.jpg"
                aria-invalid={Boolean(errors.profileImage) || undefined}
              />
              <span className="flex flex-wrap items-center gap-2">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  aria-hidden
                  tabIndex={-1}
                  onChange={(event) => pickPhoto(event.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-violet px-4 py-2 text-[13px] font-extrabold text-white shadow-[0_10px_24px_rgba(108,76,241,0.28)] transition hover:-translate-y-0.5 hover:bg-violet/90 focus:outline-none focus:ring-4 focus:ring-violet/20"
                >
                  <ImagePlus className="h-4 w-4" /> {photoFile ? "Change photo" : "Upload photo"}
                </button>
                {photoFile && (
                  <button
                    type="button"
                    onClick={clearPhoto}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-2 text-[13px] font-extrabold text-slate-500 ring-1 ring-ink/10 transition hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" /> Remove
                  </button>
                )}
              </span>
              {photoFile && <span className="block truncate text-xs font-semibold text-slate-400">{photoFile.name} — uploads after your account is created.</span>}
            </span>
            {(photoPreview || /^https?:\/\/\S+$/i.test(values.profileImage.trim())) && (
              // Local object-URL or user-pasted URL preview.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoPreview ?? values.profileImage.trim()}
                alt="Profile photo preview"
                className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-ink/10"
              />
            )}
          </span>
        </Field>
        <Field label="Password" error={errors.password}>
          <PasswordInput value={values.password} onChange={set("password")} autoComplete="new-password" invalid={Boolean(errors.password)} />
        </Field>
        <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Password requirements">
          {passwordChecks.map((check) => (
            <li key={check.label} className={`inline-flex items-center gap-1 text-xs font-semibold ${check.ok ? "text-emerald-600" : "text-slate-400"}`}>
              <Check className="h-3.5 w-3.5" /> {check.label}
            </li>
          ))}
        </ul>
        <Field label="Confirm password" error={errors.confirmPassword}>
          <PasswordInput
            value={values.confirmPassword}
            onChange={set("confirmPassword")}
            autoComplete="new-password"
            invalid={Boolean(errors.confirmPassword)}
          />
        </Field>
        <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
          {submitting ? <LoaderCircle className="h-5 w-5 animate-spin" /> : null}
          {submitting ? "Creating your account…" : "Create account"}
          {!submitting && <ArrowRight className="h-4 w-4" />}
        </button>
        <p className="text-center text-xs leading-5 text-slate-400">
          New accounts start as buyers. Sellers are approved by an admin after applying.
        </p>
      </form>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <section className="container-x py-14">
          <LoadingState label="Loading registration…" />
        </section>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
