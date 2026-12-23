"use client";

import { useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { DashboardShell } from "@/components/dashboard-shell";
import { Avatar, ErrorState, Panel, StatusBadge, TableSkeleton, text, zodErrors } from "@/components/dashboard-widgets";
import { Badge, Field, Input, PrimaryButton, Textarea } from "@/components/ui";
import { ImageUploadField } from "@/components/image-upload";
import { apiData, errorMessage } from "@/lib/api";
import { useSessionUser } from "@/lib/auth-client";
import type { AnyRecord } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name needs at least 2 characters").max(80),
  profileImage: z.union([z.literal(""), z.string().trim().url("Enter a valid image URL")]),
  phone: z.string().trim().max(30, "Phone is too long"),
  bio: z.string().trim().max(500, "Bio must be 500 characters or less"),
});

function BuyerProfileEditor({ data, onSaved }: { data: AnyRecord; onSaved: (updated: AnyRecord) => void }) {
  const [form, setForm] = useState({
    name: text(data.name, ""),
    profileImage: text(data.profileImage ?? data.image, ""),
    phone: text(data.phone, ""),
    bio: text(data.bio, ""),
  });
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
      const updated = await apiData<AnyRecord>("/buyer/profile", { method: "PATCH", body: JSON.stringify(parsed.data) });
      onSaved(updated);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
        <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
          <Panel className="text-center">
            <Avatar src={form.profileImage || (data.profileImage as string) || (data.image as string)} name={form.name || text(data.name, "")} className="mx-auto h-24 w-24 text-3xl" />
            <h2 className="mt-4 text-xl font-extrabold text-ink">{text(data.name)}</h2>
            <p className="mt-1 break-all text-sm text-slate-500">{text(data.email)}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Badge>{text(data.role, "buyer")}</Badge>
              <StatusBadge status={data.status as string} />
            </div>
            {data.bio ? <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600">{text(data.bio)}</p> : null}
          </Panel>

          <Panel title="Edit profile" subtitle="Email and role are managed by your account and cannot be changed here.">
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
              <Field label="Full name" error={errors.name}>
                <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" />
              </Field>
              <Field label="Email">
                <Input value={text(data.email, "")} disabled readOnly />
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
                  <Textarea value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} placeholder="A short line about you…" maxLength={500} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <PrimaryButton type="submit" disabled={busy}>
                  <Save className="h-4 w-4" /> {busy ? "Saving…" : "Save profile"}
                </PrimaryButton>
              </div>
            </form>
          </Panel>
        </div>
  );
}

export default function BuyerProfilePage() {
  const { data, error, loading, reload, setData } = useApi<AnyRecord>("/buyer/profile", { requireRole: "buyer" });
  const { refetch } = useSessionUser();
  return (
    <DashboardShell role="buyer" title="Profile" subtitle="Keep your buyer details up to date.">
      {loading && <TableSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && data && (
        <BuyerProfileEditor
          key={text(data.id ?? data._id ?? data.email, "buyer")}
          data={data}
          onSaved={(updated) => { setData(updated); refetch(); }}
        />
      )}
    </DashboardShell>
  );
}
