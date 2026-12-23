"use client";

import { useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { z } from "zod";
import { idOf, parseList, text, zodErrors } from "@/components/dashboard-widgets";
import { ImageUploadButton, ImageUploadField } from "@/components/image-upload";
import { Field, Input, PrimaryButton, SecondaryButton, Select, Textarea } from "@/components/ui";
import type { Category, Product } from "@/lib/types";

export const productSchema = z
  .object({
    name: z.string().trim().min(3, "Product name needs at least 3 characters").max(140),
    categoryId: z.string().min(1, "Choose a category"),
    shortDescription: z.string().trim().min(10, "Short description needs at least 10 characters").max(300, "Keep the short description under 300 characters"),
    fullDescription: z.string().trim().min(20, "Full description needs at least 20 characters").max(8000),
    thumbnailUrl: z.string().trim().url("Enter a valid thumbnail image URL"),
    previewImages: z.string(),
    fileStorageKey: z.string().trim().min(3, "Enter the storage key for the deliverable file"),
    regularPrice: z.coerce.number().positive("Regular price must be greater than 0"),
    discountPrice: z.string(),
    tags: z.string(),
    fileType: z.string().trim().min(2, "Enter the file type, e.g. ZIP or Figma"),
    fileSize: z.string().trim().min(1, "Enter the file size, e.g. 48 MB"),
  })
  .superRefine((values, ctx) => {
    for (const image of parseList(values.previewImages)) {
      if (!z.string().url().safeParse(image).success) {
        ctx.addIssue({ code: "custom", path: ["previewImages"], message: `“${image}” is not a valid image URL` });
      }
    }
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
  previewImages: string;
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
    previewImages: (product?.previewImages || []).join("\n"),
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
  const set = (key: keyof ProductFormState) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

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
      previewImages: parseList(values.previewImages),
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
        <Field label="Preview image URLs" error={errors.previewImages} hint="One URL per line (or comma separated), or upload and the URL is added for you.">
          <Textarea value={form.previewImages} onChange={set("previewImages")} placeholder={"https://…/preview-1.jpg\nhttps://…/preview-2.jpg"} className="min-h-24" />
        </Field>
        <div className="mt-2">
          <ImageUploadButton
            label="Upload preview image"
            onUploaded={(url) =>
              setForm((current) => ({
                ...current,
                previewImages: current.previewImages.trim() ? `${current.previewImages.replace(/\s+$/, "")}\n${url}` : url,
              }))
            }
          />
        </div>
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
        <PrimaryButton type="submit" disabled={busy}>
          <Save className="h-4 w-4" /> {busy ? "Saving…" : submitLabel}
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
