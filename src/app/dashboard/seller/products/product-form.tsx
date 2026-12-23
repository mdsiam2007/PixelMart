"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { idOf, parseList, text, zodErrors } from "@/components/dashboard-widgets";
import { ImageUploadField, MultiImageUploadField } from "@/components/image-upload";
import { Field, Input, PrimaryButton, SecondaryButton, Select, Textarea } from "@/components/ui";
import { apiData, errorMessage } from "@/lib/api";
import type { Category, Product } from "@/lib/types";

interface AiDescription {
  shortDescription: string;
  fullDescription: string;
  tags: string[];
}

export const productSchema = z
  .object({
    name: z.string().trim().min(3, "Product name needs at least 3 characters").max(140),
    categoryId: z.string().min(1, "Choose a category"),
    shortDescription: z.string().trim().min(10, "Short description needs at least 10 characters").max(300, "Keep the short description under 300 characters"),
    fullDescription: z.string().trim().min(20, "Full description needs at least 20 characters").max(8000),
    thumbnailUrl: z.string().trim().url("Enter a valid thumbnail image URL"),
    previewImages: z.array(z.string().trim().url("Enter a valid preview image URL")).max(10, "You can add up to 10 preview images"),
    fileStorageKey: z.string().trim().min(3, "Enter the storage key for the deliverable file"),
    regularPrice: z.coerce.number().positive("Regular price must be greater than 0"),
    discountPrice: z.string(),
    tags: z.string(),
    fileType: z.string().trim().min(2, "Enter the file type, e.g. ZIP or Figma"),
    fileSize: z.string().trim().min(1, "Enter the file size, e.g. 48 MB"),
  })
  .superRefine((values, ctx) => {
    if (parseList(values.tags).length === 0) {
      ctx.addIssue({ code: "custom", path: ["tags"], message: "Add at least one tag" });
    }
    if (values.discountPrice.trim() !== "") {
      const discount = Number(values.discountPrice);
      if (!Number.isFinite(discount) || discount <= 0) {
        ctx.addIssue({ code: "custom", path: ["discountPrice"], message: "Discount price must be greater than 0" });
      } else if (discount >= values.regularPrice) {
        ctx.addIssue({ code: "custom", path: ["discountPrice"], message: "Discount price must be lower than the regular price" });
      }
    }
  });

export interface ProductPayload {
  name: string;
  categoryId: string;
  shortDescription: string;
  fullDescription: string;
  thumbnailUrl: string;
  previewImages: string[];
  fileStorageKey: string;
  regularPrice: number;
  discountPrice?: number;
  tags: string[];
  fileType: string;
  fileSize: string;
}

interface ProductFormState {
  name: string;
  categoryId: string;
  shortDescription: string;
  fullDescription: string;
  thumbnailUrl: string;
  previewImages: string[];
  fileStorageKey: string;
  regularPrice: string;
  discountPrice: string;
  tags: string;
  fileType: string;
  fileSize: string;
}

function initialState(product?: Product | null): ProductFormState {
  return {
    name: product?.name || "",
    categoryId: product?.categoryId || "",
    shortDescription: product?.shortDescription || "",
    fullDescription: product?.fullDescription || "",
    thumbnailUrl: product?.thumbnailUrl || "",
    previewImages: product?.previewImages || [],
    fileStorageKey: text((product as { fileStorageKey?: string } | null | undefined)?.fileStorageKey, ""),
    regularPrice: product?.regularPrice ? String(product.regularPrice) : "",
    discountPrice: product?.discountPrice ? String(product.discountPrice) : "",
    tags: (product?.tags || []).join(", "),
    fileType: product?.fileType || "",
    fileSize: product?.fileSize || "",
  };
}

export function ProductForm({
  categories,
  initialProduct,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  categories: Category[];
  initialProduct?: Product | null;
  submitLabel: string;
  busy: boolean;
  onSubmit: (payload: ProductPayload) => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState<ProductFormState>(() => initialState(initialProduct));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [previewUploading, setPreviewUploading] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiConfirm, setAiConfirm] = useState(false);
  const set = (key: keyof ProductFormState) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const aiReady = form.name.trim().length >= 3;
  const hasExistingCopy = Boolean(
    form.shortDescription.trim() || form.fullDescription.trim() || form.tags.trim(),
  );

  async function generateDescription() {
    setAiConfirm(false);
    setAiBusy(true);
    try {
      const categoryName = categories.find(
        (category) => idOf(category) === form.categoryId,
      )?.name;
      const result = await apiData<AiDescription>("/ai/product-description", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim().slice(0, 120),
          ...(categoryName ? { categoryName } : {}),
          ...(form.fileType.trim() ? { fileType: form.fileType.trim().slice(0, 40) } : {}),
          ...(form.shortDescription.trim()
            ? { existingShortDescription: form.shortDescription.trim().slice(0, 300) }
            : {}),
        }),
      });
      setForm((current) => ({
        ...current,
        shortDescription: result.shortDescription,
        fullDescription: result.fullDescription,
        tags: result.tags.length ? result.tags.join(", ") : current.tags,
      }));
      setErrors((current) => {
        const next = { ...current };
        delete next.shortDescription;
        delete next.fullDescription;
        delete next.tags;
        return next;
      });
      toast.success("AI description added — review it before submitting");
    } catch (err) {
      toast.error(errorMessage(err), {
        action: { label: "Retry", onClick: () => void generateDescription() },
      });
    } finally {
      setAiBusy(false);
    }
  }

  function onGenerateClick() {
    if (!aiReady || aiBusy) return;
    // Never silently overwrite copy the seller already wrote.
    if (hasExistingCopy) {
      setAiConfirm(true);
      return;
    }
    void generateDescription();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = productSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error));
      return;
    }
    setErrors({});
    const values = parsed.data;
    onSubmit({
      name: values.name,
      categoryId: values.categoryId,
      shortDescription: values.shortDescription,
      fullDescription: values.fullDescription,
      thumbnailUrl: values.thumbnailUrl,
      previewImages: values.previewImages,
      fileStorageKey: values.fileStorageKey,
      regularPrice: values.regularPrice,
      ...(values.discountPrice.trim() !== "" ? { discountPrice: Number(values.discountPrice) } : {}),
      tags: parseList(values.tags),
      fileType: values.fileType,
      fileSize: values.fileSize,
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2">
        <Field label="Product name" error={errors.name}>
          <Input value={form.name} onChange={set("name")} placeholder="e.g. Wedding Film LUT Pack Vol. 2" />
        </Field>
      </div>
      <Field label="Category" error={errors.categoryId}>
        <Select value={form.categoryId} onChange={set("categoryId")}>
          <option value="">Choose a category…</option>
          {categories.map((category) => (
            <option key={idOf(category)} value={idOf(category)}>{category.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="File type" error={errors.fileType} hint="e.g. ZIP, Figma, MP4, PDF">
        <Input value={form.fileType} onChange={set("fileType")} placeholder="ZIP" />
      </Field>
      <div className="sm:col-span-2">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-violet-50 p-3 ring-1 ring-violet-200 dark:bg-violet-500/10 dark:ring-violet-400/30">
          <button
            type="button"
            onClick={onGenerateClick}
            disabled={!aiReady || aiBusy}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(124,58,237,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            {aiBusy ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {aiBusy ? "Generating…" : "Generate with AI"}
          </button>
          <p className="min-w-0 flex-1 text-xs leading-5 text-ink/60 dark:text-white/60">
            {aiReady
              ? "AI writes the short + full description and tags from your product name. Review before submitting."
              : "Type a product name (at least 3 characters) first, then let AI write the description and tags."}
          </p>
        </div>
        {aiConfirm && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:ring-amber-400/30">
            <p className="min-w-0 flex-1 text-sm text-amber-900 dark:text-amber-100">
              Replace your existing description and tags with AI-generated copy?
            </p>
            <button
              type="button"
              onClick={() => void generateDescription()}
              disabled={aiBusy}
              className="rounded-full bg-amber-500 px-3 py-1.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              Yes, replace
            </button>
            <button
              type="button"
              onClick={() => setAiConfirm(false)}
              className="rounded-full px-3 py-1.5 text-sm font-semibold text-amber-900 ring-1 ring-amber-300 transition hover:bg-amber-100 dark:text-amber-100 dark:ring-amber-400/40 dark:hover:bg-amber-500/20"
            >
              Keep mine
            </button>
          </div>
        )}
      </div>
      <div className="sm:col-span-2">
        <Field label="Short description" error={errors.shortDescription} hint="Shown on product cards (max 300 characters).">
          <Textarea value={form.shortDescription} onChange={set("shortDescription")} placeholder="One or two sentences that sell the outcome…" maxLength={300} className="min-h-20" />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Full description" error={errors.fullDescription} hint="What is inside, requirements, licence and delivery notes.">
          <Textarea value={form.fullDescription} onChange={set("fullDescription")} placeholder="Describe everything the buyer receives…" className="min-h-40" />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <ImageUploadField
          label="Thumbnail image"
          value={form.thumbnailUrl}
          onChange={(url) => setForm((current) => ({ ...current, thumbnailUrl: url }))}
          error={errors.thumbnailUrl}
          hint="Upload an image or paste an image URL."
        />
      </div>
      <div className="sm:col-span-2">
        <MultiImageUploadField
          label="Preview images"
          value={form.previewImages}
          onChange={(urls) => setForm((current) => ({ ...current, previewImages: urls }))}
          error={errors.previewImages}
          hint="Upload multiple screenshots at once, or add them by URL. Buyers see these on the product page."
          max={10}
          onUploadingChange={setPreviewUploading}
        />
      </div>
      <Field label="Deliverable storage key" error={errors.fileStorageKey} hint="Key of the uploaded file buyers download after payment.">
        <Input value={form.fileStorageKey} onChange={set("fileStorageKey")} placeholder="products/my-pack.zip" />
      </Field>
      <Field label="File size" error={errors.fileSize}>
        <Input value={form.fileSize} onChange={set("fileSize")} placeholder="48 MB" />
      </Field>
      <Field label="Regular price (USD)" error={errors.regularPrice}>
        <Input value={form.regularPrice} onChange={set("regularPrice")} placeholder="29" inputMode="decimal" type="number" min="0" step="0.01" />
      </Field>
      <Field label="Discount price (USD, optional)" error={errors.discountPrice}>
        <Input value={form.discountPrice} onChange={set("discountPrice")} placeholder="19" inputMode="decimal" type="number" min="0" step="0.01" />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Tags" error={errors.tags} hint="Comma separated, e.g. wedding, lut, premiere pro">
          <Input value={form.tags} onChange={set("tags")} placeholder="wedding, lut, premiere pro" />
        </Field>
      </div>
      {/* Sticky action bar: Save/Cancel stay reachable while the long form scrolls (modal sheet or page). */}
      <div className="sticky bottom-3 z-10 flex flex-wrap gap-2 rounded-2xl bg-white/95 p-2 shadow-[0_12px_35px_rgba(22,20,43,0.14)] ring-1 ring-ink/10 backdrop-blur sm:col-span-2">
        <PrimaryButton type="submit" disabled={busy || previewUploading}>
          <Save className="h-4 w-4" /> {busy ? "Saving…" : previewUploading ? "Uploading previews…" : submitLabel}
        </PrimaryButton>
        {onCancel && (
          <SecondaryButton type="button" onClick={onCancel} disabled={busy}>
            Cancel
          </SecondaryButton>
        )}
      </div>
    </form>
  );
}
