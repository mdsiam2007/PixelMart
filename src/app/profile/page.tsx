"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { BadgeCheck, LoaderCircle, Mail, Save, ShieldCheck, Store, UserRound } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { ApiError, apiData, errorMessage } from "@/lib/api";
import { authClient, dashboardPath, useSessionUser } from "@/lib/auth-client";
import type { AnyRecord } from "@/lib/types";
import { Guard } from "@/components/guard";
import { ImageUploadField } from "@/components/image-upload";
import { ArrowLink, Badge, Field, Input, SectionHeading, Textarea, statusTone } from "@/components/ui";
import { zodFieldErrors } from "@/components/auth-card";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
  profileImage: z
    .string()
    .trim()
    .refine((value) => value === "" || /^https?:\/\/\S+$/i.test(value), "Enter a valid image URL starting with http:// or https://"),
  phone: z
    .string()
    .trim()
    .refine((value) => value === "" || /^[+()\-.\s\d]{6,20}$/.test(value), "Enter a valid phone number"),
  bio: z.string().trim().max(500, "Bio must be 500 characters or less"),
  storeName: z
    .string()
    .trim()
    .refine((value) => value === "" || value.length >= 2, "Store name must be at least 2 characters"),
  storeDescription: z
    .string()
    .trim()
    .refine((value) => value === "" || value.length >= 10, "Store description must be at least 10 characters")
    .refine((value) => value.length <= 600, "Store description is too long"),
});

type ProfileValues = z.infer<typeof profileSchema>;

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function ProfileContent() {
  const { user, refetch } = useSessionUser();
  const role = user?.role ?? "buyer";
  const isAdmin = role === "admin";
  const isSeller = role === "seller";

  const [values, setValues] = useState<ProfileValues>({
    name: "",
    profileImage: "",
    phone: "",
    bio: "",
    storeName: "",
    storeDescription: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const initialisedRef = useRef(false);

  // Seed the form from the session immediately, then enrich it from the
  // role-specific profile endpoint (buyer) or seller application (seller).
  useEffect(() => {
    if (!user || initialisedRef.current) return;
    initialisedRef.current = true;
    setValues((current) => ({
      ...current,
      name: user.name ?? "",
      profileImage: text(user.profileImage) || text(user.image),
      phone: text(user.phone),
      bio: text(user.bio),
    }));

    if (user.role === "admin") return;

    let cancelled = false;
    (async () => {
      try {
        if (user.role === "seller") {
          const application = await apiData<AnyRecord | null>("/seller/application").catch((error: unknown) => {
            if (error instanceof ApiError && error.status === 404) return null;
            throw error;
          });
          // Server nests the application: { sellerApplication: {...} }.
          const app = (application?.sellerApplication ?? application ?? null) as AnyRecord | null;
          if (!cancelled && app) {
            setValues((current) => ({
              ...current,
              storeName: text(app.storeName) || current.storeName,
              storeDescription: text(app.storeDescription) || current.storeDescription,
            }));
          }
        } else {
          const profile = await apiData<AnyRecord>("/buyer/profile");
          if (!cancelled && profile) {
            setValues((current) => ({
              ...current,
              name: text(profile.name) || current.name,
              profileImage: text(profile.profileImage) || text(profile.image) || current.profileImage,
              phone: text(profile.phone) || current.phone,
              bio: text(profile.bio) || current.bio,
            }));
          }
        }
      } catch (error) {
        if (!cancelled) toast.error(`Could not load your saved profile: ${errorMessage(error)}`);
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const set = (key: keyof ProfileValues) => (value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (key === "profileImage") setAvatarBroken(false);
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (isAdmin) return;
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const payload: AnyRecord = {
        name: parsed.data.name,
        profileImage: parsed.data.profileImage || null,
        phone: parsed.data.phone,
        bio: parsed.data.bio,
      };
      if (isSeller) {
        if (parsed.data.storeName) payload.storeName = parsed.data.storeName;
        if (parsed.data.storeDescription) payload.storeDescription = parsed.data.storeDescription;
      }
      await apiData(isSeller ? "/seller/profile" : "/buyer/profile", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      toast.success("Profile updated");
      refetch();
      // Refresh the server session too so the navbar/dashboard pick up the
      // new name and photo without a manual reload.
      try {
        await authClient.getSession();
      } catch {
        // Non-fatal: the profile itself was saved.
      }
      refetch();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const initials = (values.name || user?.name || "P")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <section className="container-x py-10 sm:py-14">
      <SectionHeading
        eyebrow="Your account"
        title="Profile"
        message="Keep your public details up to date. Your role and account status are managed by PixelMart admins."
        action={<ArrowLink href={dashboardPath(role)}>My dashboard</ArrowLink>}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.6fr]">
        <aside className="card p-6 text-center sm:p-8">
          {values.profileImage && !avatarBroken ? (
            // Profile photos are arbitrary user-provided URLs, so a plain img avoids remote-host config failures.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={values.profileImage}
              alt={values.name || "Profile photo"}
              onError={() => setAvatarBroken(true)}
              className="mx-auto h-28 w-28 rounded-full object-cover ring-4 ring-violet/15"
            />
          ) : (
            <span className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-violet to-coral text-3xl font-extrabold text-white ring-4 ring-violet/15">
              {initials || <UserRound className="h-10 w-10" />}
            </span>
          )}
          <h2 className="mt-4 break-words text-xl font-extrabold text-ink">{values.name || user?.name}</h2>
          <p className="mt-1 flex items-center justify-center gap-1.5 break-all text-sm text-slate-500">
            <Mail className="h-4 w-4 shrink-0" /> {user?.email}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Badge tone={role === "admin" ? "coral" : role === "seller" ? "violet" : "slate"}>
              {role === "seller" && <BadgeCheck className="h-3.5 w-3.5" />}
              {role}
            </Badge>
            <Badge tone={statusTone(user?.status ?? "active")}>{user?.status ?? "active"}</Badge>
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-400">Role and account status are read-only.</p>
          {role === "buyer" && (
            <Link href="/become-seller" className="btn-secondary mt-5 w-full">
              <Store className="h-4 w-4" /> Become a seller
            </Link>
          )}
        </aside>

        <div className="card p-6 sm:p-8">
          {isAdmin ? (
            <div className="py-4 text-center">
              <ShieldCheck className="mx-auto h-12 w-12 text-violet" />
              <h2 className="mt-4 text-2xl font-extrabold text-ink">Admin profile</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Admin account details are managed from the admin dashboard rather than the public profile editor.
              </p>
              <dl className="mx-auto mt-6 max-w-md space-y-3 text-left text-sm">
                <div className="flex justify-between gap-4 rounded-2xl bg-cream/80 px-4 py-3">
                  <dt className="font-bold text-slate-500">Name</dt>
                  <dd className="break-words text-right font-extrabold text-ink">{user?.name}</dd>
                </div>
                <div className="flex justify-between gap-4 rounded-2xl bg-cream/80 px-4 py-3">
                  <dt className="font-bold text-slate-500">Email</dt>
                  <dd className="break-all text-right font-extrabold text-ink">{user?.email}</dd>
                </div>
                <div className="flex justify-between gap-4 rounded-2xl bg-cream/80 px-4 py-3">
                  <dt className="font-bold text-slate-500">Role / status</dt>
                  <dd className="font-extrabold capitalize text-ink">
                    {role} · {user?.status ?? "active"}
                  </dd>
                </div>
              </dl>
              <div className="mt-7 flex justify-center">
                <ArrowLink href={dashboardPath("admin")}>Open admin dashboard</ArrowLink>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-ink">Edit profile</h2>
                {loadingProfile && !isAdmin && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400">
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> Loading saved details…
                  </span>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" error={errors.name}>
                  <Input
                    value={values.name}
                    onChange={(event) => set("name")(event.target.value)}
                    autoComplete="name"
                    placeholder="Your name"
                    aria-invalid={Boolean(errors.name) || undefined}
                  />
                </Field>
                <Field label="Phone (optional)" error={errors.phone}>
                  <Input
                    type="tel"
                    value={values.phone}
                    onChange={(event) => set("phone")(event.target.value)}
                    autoComplete="tel"
                    placeholder="+880 1XXX-XXXXXX"
                    aria-invalid={Boolean(errors.phone) || undefined}
                  />
                </Field>
              </div>
              <ImageUploadField
                label="Profile photo (optional)"
                value={values.profileImage}
                onChange={(url) => set("profileImage")(url)}
                error={errors.profileImage}
                hint="Upload a photo or paste an image link — the preview updates as you type."
                placeholder="https://example.com/photo.jpg"
                previewClassName="h-14 w-14 rounded-full"
              />
              <Field label="Bio (optional)" error={errors.bio}>
                <Textarea
                  value={values.bio}
                  onChange={(event) => set("bio")(event.target.value)}
                  placeholder="A short line about you…"
                  className="min-h-20"
                  aria-invalid={Boolean(errors.bio) || undefined}
                />
              </Field>

              {isSeller && (
                <div className="space-y-4 rounded-3xl border border-violet/15 bg-violet/[0.03] p-4 sm:p-5">
                  <h3 className="flex items-center gap-2 font-extrabold text-ink">
                    <Store className="h-5 w-5 text-violet" /> Store details
                  </h3>
                  <Field label="Store name" error={errors.storeName}>
                    <Input
                      value={values.storeName}
                      onChange={(event) => set("storeName")(event.target.value)}
                      placeholder="Your store name"
                      autoComplete="organization"
                      aria-invalid={Boolean(errors.storeName) || undefined}
                    />
                  </Field>
                  <Field label="Store description" error={errors.storeDescription}>
                    <Textarea
                      value={values.storeDescription}
                      onChange={(event) => set("storeDescription")(event.target.value)}
                      placeholder="What your store creates and who it is for…"
                      className="min-h-20"
                      aria-invalid={Boolean(errors.storeDescription) || undefined}
                    />
                  </Field>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                <button type="submit" disabled={saving || (loadingProfile && !isAdmin)} className="btn-primary !px-7 !py-3">
                  {saving ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Save className="h-4 w-4" />}
                  {saving ? "Saving…" : "Save profile"}
                </button>
                <Link href={dashboardPath(role)} className="btn-secondary !py-3">
                  Back to dashboard
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export default function ProfilePage() {
  return (
    <Guard>
      <ProfileContent />
    </Guard>
  );
}
