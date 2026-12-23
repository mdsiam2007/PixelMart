"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { BadgeCheck, ExternalLink, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { DashboardShell } from "@/components/dashboard-shell";
import { Avatar, ErrorState, Panel, StatusBadge, TableSkeleton, text, zodErrors } from "@/components/dashboard-widgets";
import { Badge, Field, Input, PrimaryButton, Textarea } from "@/components/ui";
import { ImageUploadField } from "@/components/image-upload";
import { apiData, errorMessage } from "@/lib/api";
import { useSessionUser } from "@/lib/auth-client";
import { dateText } from "@/lib/format";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name needs at least 2 characters").max(80),
  profileImage: z.union([z.literal(""), z.string().trim().url("Enter a valid image URL")]),
  phone: z.string().trim().max(30, "Phone is too long"),
  bio: z.string().trim().max(500, "Bio must be 500 characters or less"),
  storeName: z.string().trim().min(2, "Store name needs at least 2 characters").max(100),
  storeDescription: z.string().trim().max(1000, "Store description must be 1000 characters or less"),
});

const verificationSchema = z.object({
  info: z.string().trim().min(20, "Tell us a bit more (at least 20 characters): portfolio links, socials, past work…").max(2000),
});

function pick(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value;
  }
  return "";
}

export default function SellerProfilePage() {
  const { user, refetch } = useSessionUser();
  const { data, error, loading, reload } = useApi<AnyRecord>("/seller/application", { requireRole: "seller" });

  const application = (data?.sellerApplication ?? data?.application ?? data ?? {}) as AnyRecord;
  const profile = (data?.user ?? data?.profile ?? data ?? {}) as AnyRecord;
  const verification = (data?.sellerVerification ?? data?.verification ?? application.verification ?? profile.sellerVerification ?? {}) as AnyRecord;
  const applicationStatus = pick(application.status, data?.applicationStatus, profile.sellerStatus);
  const verificationStatus = pick(verification.status, data?.verificationStatus);
  const verified = Boolean(verification.verifiedBadge ?? profile.sellerVerified ?? data?.verifiedBadge);

  const [info, setInfo] = useState("");
  const [infoError, setInfoError] = useState("");
  const [verifyBusy, setVerifyBusy] = useState(false);

  const initialForm = {
    name: pick(profile.name, user?.name),
    profileImage: pick(profile.profileImage, profile.image, user?.profileImage ?? undefined, user?.image ?? undefined),
    phone: pick(profile.phone, user?.phone),
    bio: pick(profile.bio, user?.bio),
    storeName: pick(application.storeName, profile.storeName, data?.storeName),
    storeDescription: pick(application.storeDescription, profile.storeDescription, data?.storeDescription),
  };

  async function requestVerification(event: FormEvent) {
    event.preventDefault();
    const parsed = verificationSchema.safeParse({ info });
    if (!parsed.success) {
      setInfoError(zodErrors(parsed.error).info || "Please add more detail");
      return;
    }
    setInfoError("");
    setVerifyBusy(true);
    try {
      await apiData("/seller/verification", { method: "POST", body: JSON.stringify(parsed.data) });
      toast.success("Verification request submitted for admin review");
      setInfo("");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setVerifyBusy(false);
    }
  }

  return (
    <DashboardShell role="seller" title="Seller profile" subtitle="Your store identity, application and verification status.">
      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && (
        <div className="space-y-6">
          <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
            <Panel className="text-center">
              <Avatar src={initialForm.profileImage || null} name={initialForm.name} className="mx-auto h-24 w-24 text-3xl" />
              <h2 className="mt-4 flex items-center justify-center gap-1.5 text-xl font-extrabold text-ink">
                {initialForm.storeName || initialForm.name || "Your store"}
                {verified && <BadgeCheck className="h-5 w-5 text-violet" aria-label="Verified seller" />}
              </h2>
              <p className="mt-1 text-sm text-slate-500">{initialForm.name} · {text(user?.email, "")}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Badge>seller</Badge>
                {applicationStatus && <StatusBadge status={applicationStatus} />}
                {verified ? <Badge tone="green">Verified badge</Badge> : verificationStatus ? <StatusBadge status={verificationStatus} /> : null}
              </div>
              {(application.rejectionReason || verification.rejectionReason) && (
                <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-left text-sm text-red-700">
                  {text(application.rejectionReason || verification.rejectionReason)}
                </p>
              )}
              {application.createdAt && (
                <p className="mt-4 text-xs text-slate-500">Application submitted {dateText(application.createdAt as string)}</p>
              )}
              {user?.id && (
                <Link
                  href={`/sellers/${user.id}`}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-violet hover:underline"
                >
                  View public seller profile <ExternalLink className="h-4 w-4" />
                </Link>
              )}
            </Panel>

            <SellerProfileEditor
              key={text(user?.id ?? profile.id ?? profile._id ?? user?.email, "seller")}
              initial={initialForm}
              onSaved={async () => { refetch(); await reload(); }}
            />
          </div>

          <Panel
            title="Seller verification"
            subtitle={
              verified
                ? "You have the verified badge — buyers see it next to your name."
                : verificationStatus === "pending"
                  ? "Your verification request is waiting for admin review."
                  : "Earn the verified badge by sharing proof of your work and identity."
            }
          >
            {verified ? (
              <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
                <ShieldCheck className="h-5 w-5" /> Verified seller — nothing more to do here.
              </p>
            ) : (
              <form onSubmit={requestVerification} className="space-y-4" noValidate>
                {verification.info && (
                  <p className="rounded-2xl bg-cream px-4 py-3 text-sm leading-6 text-slate-600">
                    <span className="font-extrabold text-ink">Previous submission:</span> {text(verification.info)}
                  </p>
                )}
                <Field label="Verification information" error={infoError} hint="Portfolio links, social profiles, business details — anything that proves this store is really you.">
                  <Textarea
                    value={info}
                    onChange={(event) => setInfo(event.target.value)}
                    placeholder="Portfolio: https://… · Instagram: @… · Trading since…"
                    maxLength={2000}
                    className="min-h-32"
                  />
                </Field>
                <PrimaryButton type="submit" disabled={verifyBusy}>
                  <ShieldCheck className="h-4 w-4" /> {verifyBusy ? "Submitting…" : verificationStatus === "pending" ? "Update verification request" : "Request verification"}
                </PrimaryButton>
              </form>
            )}
          </Panel>
        </div>
      )}
    </DashboardShell>
  );
}

type SellerFormState = {
  name: string;
  profileImage: string;
  phone: string;
  bio: string;
  storeName: string;
  storeDescription: string;
};

function SellerProfileEditor({ initial, onSaved }: { initial: SellerFormState; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState<SellerFormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = profileSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await apiData("/seller/profile", { method: "PATCH", body: JSON.stringify(parsed.data) });
      toast.success("Seller profile updated");
      await onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Store & profile details" subtitle="Shown on your public seller page and product cards.">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Full name" error={errors.name}>
          <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </Field>
        <Field label="Store name" error={errors.storeName}>
          <Input value={form.storeName} onChange={(event) => setForm({ ...form, storeName: event.target.value })} placeholder="e.g. Framio Motion Studio" />
        </Field>
        <ImageUploadField
          label="Profile photo"
          value={form.profileImage}
          onChange={(url) => setForm({ ...form, profileImage: url })}
          error={errors.profileImage}
          hint="Upload an image or paste a public https image link."
          previewClassName="h-12 w-12 rounded-full"
        />
        <Field label="Phone" error={errors.phone}>
          <Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+880…" inputMode="tel" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Bio" error={errors.bio}>
            <Textarea value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} maxLength={500} placeholder="Who you are and what you create…" />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Store description" error={errors.storeDescription}>
            <Textarea
              value={form.storeDescription}
              onChange={(event) => setForm({ ...form, storeDescription: event.target.value })}
              maxLength={1000}
              placeholder="What buyers can expect from your store…"
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <PrimaryButton type="submit" disabled={busy}>
            <Save className="h-4 w-4" /> {busy ? "Saving…" : "Save seller profile"}
          </PrimaryButton>
        </div>
      </form>
    </Panel>
  );
}
