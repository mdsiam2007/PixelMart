"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { apiData, errorMessage } from "@/lib/api";
import { Field, Input } from "@/components/ui";

interface UploadedImage {
  url: string;
  displayUrl?: string;
  thumbUrl?: string;
}

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024;
// Keep the base64 payload comfortably below the server's 2mb JSON limit.
const MAX_UPLOAD_BYTES = 1_100_000;
const MAX_DIMENSION = 1600;

function blobToBase64(blob: Blob): Promise<string> {
  return blob.arrayBuffer().then((buffer) => {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file could not be read as an image."));
    };
    image.src = url;
  });
}

function canvasBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Image compression failed. Please try another image."))),
      "image/jpeg",
      quality,
    );
  });
}

/**
 * Resize/compress in the browser so the base64 payload stays small.
 * Small files (and GIFs, which would lose animation on canvas) go as-is.
 */
async function prepareImage(file: File): Promise<Blob> {
  if (file.size <= MAX_UPLOAD_BYTES && (file.type === "image/gif" || file.type === "image/png")) {
    return file;
  }
  const image = await loadImage(file);
  let scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
  let quality = 0.85;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image compression is not available in this browser.");
    // JPEG has no transparency; paint white behind transparent PNG/WebP art.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await canvasBlob(canvas, quality);
    if (blob.size <= MAX_UPLOAD_BYTES) return blob;
    scale *= 0.75;
    quality = Math.max(0.6, quality - 0.1);
  }
  throw new Error("That image is too large even after compression. Please choose a smaller image.");
}

/** Returns an error message when the picked file cannot be uploaded. */
export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Please choose a PNG, JPG, WebP or GIF image.";
  if (file.size > MAX_ORIGINAL_BYTES) return "That image is larger than 15 MB. Please choose a smaller image.";
  return null;
}

/**
 * Uploads through the PixelMart server proxy (login required; the ImgBB
 * key never reaches the client) and resolves with the hosted image.
 */
export async function uploadImageFile(file: File): Promise<UploadedImage> {
  const invalid = validateImageFile(file);
  if (invalid) throw new Error(invalid);
  const prepared = await prepareImage(file);
  const image = await blobToBase64(prepared);
  const name = file.name.replace(/\.[^.]+$/, "").slice(0, 80) || undefined;
  return apiData<UploadedImage>("/uploads/image", {
    method: "POST",
    body: JSON.stringify({ image, name }),
  });
}

/**
 * Upload button that sends the image through the PixelMart server
 * (the ImgBB API key stays on the backend) and reports the hosted URL.
 */
export function ImageUploadButton({
  onUploaded,
  label = "Upload image",
  className,
}: {
  onUploaded: (url: string) => void;
  label?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  useEffect(() => () => {
    if (localPreview) URL.revokeObjectURL(localPreview);
  }, [localPreview]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setLocalPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const uploaded = await uploadImageFile(file);
      onUploaded(uploaded.url);
      toast.success("Image uploaded");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUploading(false);
      setLocalPreview(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <span className="inline-flex items-center gap-2.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={(event) => {
          event.preventDefault();
          inputRef.current?.click();
        }}
        className={
          className ??
          "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-violet px-4 py-2 text-[13px] font-extrabold text-white shadow-[0_10px_24px_rgba(108,76,241,0.28)] transition hover:-translate-y-0.5 hover:bg-violet/90 focus:outline-none focus:ring-4 focus:ring-violet/20 disabled:cursor-wait disabled:opacity-70"
        }
      >
        {uploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        {uploading ? "Uploading…" : label}
      </button>
      {localPreview && (
        // Local object-URL preview of the file being uploaded.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={localPreview} alt="" className="h-10 w-14 rounded-lg object-cover ring-1 ring-ink/10" />
      )}
    </span>
  );
}

/**
 * Image URL field with an upload button and live preview.
 * Pasting a URL by hand keeps working exactly as before.
 */
export function ImageUploadField({
  label,
  value,
  onChange,
  error,
  hint,
  placeholder = "https://…",
  previewClassName = "h-12 w-16 rounded-xl",
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
  previewClassName?: string;
}) {
  const [previewBroken, setPreviewBroken] = useState(false);
  const showPreview = /^https?:\/\/\S+$/i.test(value.trim()) && !previewBroken;

  return (
    <Field label={label} error={error} hint={hint}>
      <span className="flex items-start gap-3">
        <span className="min-w-0 flex-1 space-y-2">
          <Input
            type="url"
            value={value}
            onChange={(event) => {
              setPreviewBroken(false);
              onChange(event.target.value);
            }}
            placeholder={placeholder}
            inputMode="url"
            aria-invalid={Boolean(error) || undefined}
          />
          <ImageUploadButton
            onUploaded={(url) => {
              setPreviewBroken(false);
              onChange(url);
            }}
          />
        </span>
        {showPreview && (
          // Arbitrary user/hosted URLs, so a plain img avoids remote-host config failures.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value.trim()}
            alt={`${label} preview`}
            onError={() => setPreviewBroken(true)}
            className={`${previewClassName} shrink-0 object-cover ring-1 ring-ink/10`}
          />
        )}
      </span>
    </Field>
  );
}
