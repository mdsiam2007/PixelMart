"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { BadgeCheck, CircleAlert, Clock3, LoaderCircle, Send, ShieldCheck, Store, TrendingUp, Wallet } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { ApiError, apiData, errorMessage } from "@/lib/api";
import { dashboardPath, refreshSession, useSessionUser } from "@/lib/auth-client";
import { dateText } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { Guard } from "@/components/guard";
import { ArrowLink, Badge, Field, Input, LoadingState, SectionHeading, Textarea, statusTone } from "@/components/ui";
import { zodFieldErrors } from "@/components/auth-card";

const applicationSchema = z.object({
  storeName: z.string().trim().min(2, "Store name must be at least 2 characters").max(80, "Store name is too long"),
  storeDescription: z
    .string()
    .trim()
    .min(10, "Tell buyers a little more — at least 10 characters")
    .max(600, "Store description is too long"),
  details: z.string().trim().max(1000, "Details are too long"),
});

const benefits = [
  { icon: Store, title: "Your own storefront", text: "List UI kits, templates, source code, graphics and e-books under your store name." },
  { icon: TrendingUp, title: "Reach more buyers", text: "Approved products appear in Explore, search and AI recommendations." },
  { icon: Wallet, title: "Track every sale", text: "Seller analytics show orders, revenue and your best-performing products." },
];

function BecomeSellerContent() {
  const { user } = useSessionUser();
  const [application, setApplication] = useState<AnyRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [values, setValues] = useState({ storeName: "", storeDescription: "", details: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setLoadError(null);
    }
    try {
      const data = await apiData<AnyRecord | null>("/seller/application");
      // Server returns { role, sellerApplication: {...}, sellerVerification }
      // — unwrap the nested application before reading its fields.
      const app = (data?.sellerApplication ?? data ?? null) as AnyRecord | null;
      setApplication(app);
      if (app) {
        setValues({
          storeName: String(app.storeName ?? ""),
          storeDescription: String(app.storeDescription ?? ""),
          details: String(app.details ?? ""),
        });
      }
    } catch (error) {
      // A buyer who has never applied may simply have no application yet.
      if (error instanceof ApiError && error.status === 404) {
        setApplication(null);
      } else if (!silent) {
        setLoadError(errorMessage(error));
      }
      // Silent background polls keep the current UI on transient errors.
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial application fetch — only once a user is signed in, so guests
    // being redirected by the Guard never trigger a console 401.
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load, user]);

  // The API returns { status: "none" } for buyers who never applied — that is
  // "no application", not a pending one, so the form must show.
  const rawStatus = application?.status ? String(application.status).toLowerCase() : null;
  const status = rawStatus === "none" || rawStatus === "" ? null : rawStatus;
  const isSeller = user?.role === "seller";
  const isAdmin = user?.role === "admin";
  const showForm = !isSeller && !isAdmin && (status === null || status === "rejected");

  // While pending, re-check quietly so approval appears without a manual
  // reload — and refresh the session role the moment it is approved, so
  // seller access works immediately (no logout/login needed).
  useEffect(() => {
    if (status !== "pending") return;
    const timer = window.setInterval(() => void load(true), 15000);
    const onFocus = () => void load(true);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [load, status]);

  const refreshedForApproval = useRef(false);
  useEffect(() => {
    if (status === "approved" && user && user.role !== "seller" && !refreshedForApproval.current) {
      refreshedForApproval.current = true;
      void refreshSession().catch(() => null);
    }
    if (status !== "approved") refreshedForApproval.current = false;
  }, [status, user]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = applicationSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const created = await apiData<AnyRecord>("/seller/apply", {
        method: "POST",
        body: JSON.stringify({
          storeName: parsed.data.storeName,
          storeDescription: parsed.data.storeDescription,
          ...(parsed.data.details ? { details: parsed.data.details } : {}),
        }),
      });
      const createdApp = (created?.sellerApplication ?? created ?? null) as AnyRecord | null;
      setApplication(
        createdApp && typeof createdApp === "object"
          ? { ...parsed.data, ...createdApp, status: String(createdApp.status ?? "pending") }
          : { status: "pending", ...parsed.data },
      );
      toast.success("Seller application submitted for admin review");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container-x py-10 sm:py-14">
      <SectionHeading
        eyebrow="Sell on PixelMart"
        title="Become a seller"
        message="Turn your digital creations into income. Apply with your store details and an admin will review your application."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.25fr]">
        <div className="space-y-4">
          {benefits.map((benefit) => (
            <div key={benefit.title} className="card flex gap-4 p-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet/10 text-violet">
                <benefit.icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-extrabold text-ink">{benefit.title}</span>
                <span className="mt-1 block text-sm leading-6 text-slate-500">{benefit.text}</span>
              </span>
            </div>
          ))}
          <p className="flex items-start gap-2 px-1 text-xs leading-5 text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet" />
            Seller accounts are approved by a PixelMart admin. Your buyer purchases and downloads stay available either way.
          </p>
        </div>

        <div className="card p-6 sm:p-8">
          {loading ? (
            <LoadingState label="Checking your seller application…" />
          ) : loadError ? (
            <div className="py-6 text-center">
              <CircleAlert className="mx-auto h-10 w-10 text-coral" />
              <h2 className="mt-3 text-lg font-extrabold text-ink">Could not load your application</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{loadError}</p>
              <button type="button" onClick={() => void load()} className="btn-primary mt-5">
                Try again
              </button>
            </div>
          ) : isAdmin ? (
            <div className="py-6 text-center">
              <ShieldCheck className="mx-auto h-12 w-12 text-violet" />
              <h2 className="mt-4 text-2xl font-extrabold text-ink">Admins review sellers</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                You are signed in as an admin, so there is no need to apply. Review pending seller applications from your admin dashboard.
              </p>
              <div className="mt-6 flex justify-center">
                <ArrowLink href={dashboardPath("admin")}>Open admin dashboard</ArrowLink>
              </div>
            </div>
          ) : isSeller || status === "approved" ? (
            <div className="py-6 text-center">
              <BadgeCheck className="mx-auto h-14 w-14 text-emerald-500" />
              <h2 className="mt-4 text-2xl font-extrabold text-ink">You are a PixelMart seller</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {application?.storeName ? (
                  <>
                    <strong className="text-ink">{String(application.storeName)}</strong> is approved. Add products, track sales and grow your store
                    from the seller dashboard.
                  </>
                ) : (
                  "Your seller account is approved. Add products, track sales and grow your store from the seller dashboard."
                )}
                {!isSeller && " Your account role is being updated — the seller dashboard will open right away."}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <ArrowLink href={dashboardPath("seller")}>Open seller dashboard</ArrowLink>
                <Link href="/explore" className="btn-secondary">
                  Explore products
                </Link>
              </div>
            </div>
          ) : status === "pending" ? (
            <div className="py-6 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-100 text-amber-600">
                <Clock3 className="h-7 w-7" />
              </span>
              <h2 className="mt-4 text-2xl font-extrabold text-ink">Application under review</h2>
              <div className="mt-3 flex justify-center">
                <Badge tone={statusTone("pending")}>Pending</Badge>
              </div>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
                {application?.storeName ? (
                  <>
                    Your store <strong className="text-ink">{String(application.storeName)}</strong> is waiting for admin approval
                    {application.submittedAt ? ` (submitted ${dateText(String(application.submittedAt))})` : ""}. We will update your account role as
                    soon as it is approved.
                  </>
                ) : (
                  "Your application is waiting for admin approval. We will update your account role as soon as it is approved."
                )}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/explore" className="btn-primary">
                  Keep exploring
                </Link>
                <button type="button" onClick={() => void load(true)} className="btn-secondary">
                  Refresh status
                </button>
              </div>
            </div>
          ) : (
            <>
              {status === "rejected" && (
                <div role="alert" className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm leading-6 text-red-700">
                  <p className="flex items-center gap-2 font-extrabold">
                    <CircleAlert className="h-4 w-4 shrink-0" /> Your previous application was not approved
                  </p>
                  {application?.rejectionReason ? (
                    <p className="mt-1">{String(application.rejectionReason)}</p>
                  ) : (
                    <p className="mt-1">Update your store details below and apply again.</p>
                  )}
                </div>
              )}
              <h2 className="text-xl font-extrabold text-ink">{status === "rejected" ? "Apply again" : "Seller application"}</h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">
                Applying as <strong className="text-ink">{user?.name}</strong> ({user?.email}). An admin reviews every application before seller
                access is granted.
              </p>
              {showForm && (
                <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
                  <Field label="Store name" error={errors.storeName} hint="This is the name buyers will see on your products.">
                    <Input
                      value={values.storeName}
                      onChange={(event) => setValues((current) => ({ ...current, storeName: event.target.value }))}
                      placeholder="e.g. PixelCraft Studio"
                      autoComplete="organization"
                      aria-invalid={Boolean(errors.storeName) || undefined}
                    />
                  </Field>
                  <Field label="Store description" error={errors.storeDescription}>
                    <Textarea
                      value={values.storeDescription}
                      onChange={(event) => setValues((current) => ({ ...current, storeDescription: event.target.value }))}
                      placeholder="What do you create? Who is it for? e.g. Premium UI kits and dashboard templates for SaaS teams."
                      aria-invalid={Boolean(errors.storeDescription) || undefined}
                    />
                  </Field>
                  <Field label="Additional details (optional)" error={errors.details} hint="Portfolio links, experience, or anything that helps the admin review.">
                    <Textarea
                      value={values.details}
                      onChange={(event) => setValues((current) => ({ ...current, details: event.target.value }))}
                      placeholder="Links to your portfolio or previous work…"
                      className="min-h-20"
                      aria-invalid={Boolean(errors.details) || undefined}
                    />
                  </Field>
                  <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
                    {submitting ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Send className="h-4 w-4" />}
                    {submitting ? "Submitting application…" : status === "rejected" ? "Reapply as seller" : "Submit application"}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default function BecomeSellerPage() {
  return (
    <Guard>
      <BecomeSellerContent />
    </Guard>
  );
}
