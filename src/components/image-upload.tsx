"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Link2, LoaderCircle, Plus, RotateCcw, Upload, X } from "lucide-react";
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

interface PreviewTile {
  id: string;
  url?: string;
  localUrl?: string;
  file?: File;
  status: "done" | "uploading" | "error";
  error?: string;
}

let tileCounter = 0;
function tileId(): string {
  tileCounter += 1;
  return `tile-${Date.now()}-${tileCounter}`;
}

/**
 * Multi-image gallery field: pick or drop many images at once, each tile
 * uploads through the backend proxy (max 3 in parallel) with its own
 * progress/error/retry state. Hosted URLs are reported in tile order;
 * manual URL paste is available under "Add by URL".
 */
export function MultiImageUploadField({
  label,
  value,
  onChange,
  error,
  hint,
  max = 10,
  onUploadingChange,
}: {
  label: string;
  value: string[];
  onChange: (urls: string[]) => void;
  error?: string;
  hint?: string;
  max?: number;
  onUploadingChange?: (uploading: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [tiles, setTiles] = useState<PreviewTile[]>(() =>
    value.map((url) => ({ id: tileId(), url, status: "done" as const })),
  );
  const [dragging, setDragging] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [urlText, setUrlText] = useState("");
  const tilesRef = useRef(tiles);
  tilesRef.current = tiles;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const uploading = tiles.some((tile) => tile.status === "uploading");
  useEffect(() => {
    onUploadingChange?.(uploading);
  }, [uploading, onUploadingChange]);

  // Revoke local previews on unmount.
  useEffect(
    () => () => {
      for (const tile of tilesRef.current) {
        if (tile.localUrl) URL.revokeObjectURL(tile.localUrl);
      }
    },
    [],
  );

  function commit(next: PreviewTile[]) {
    setTiles(next);
    tilesRef.current = next;
    onChangeRef.current(
      next.filter((tile) => tile.status === "done" && tile.url).map((tile) => tile.url as string),
    );
  }

  async function uploadTile(tile: PreviewTile) {
    if (!tile.file) return;
    try {
      const uploaded = await uploadImageFile(tile.file);
      commit(
        tilesRef.current.map((item) =>
          item.id === tile.id
            ? { ...item, url: uploaded.url, status: "done" as const, error: undefined }
            : item,
        ),
      );
    } catch (err) {
      commit(
        tilesRef.current.map((item) =>
          item.id === tile.id
            ? { ...item, status: "error" as const, error: errorMessage(err) }
            : item,
        ),
      );
    }
  }

  async function uploadMany(newTiles: PreviewTile[]) {
    const queue = [...newTiles];
    const workers = Array.from({ length: Math.min(3, queue.length) }, async () => {
      for (;;) {
        const tile = queue.shift();
        if (!tile) return;
        // Skip tiles removed while queued.
        if (!tilesRef.current.some((item) => item.id === tile.id)) continue;
        await uploadTile(tile);
      }
    });
    await Promise.all(workers);
  }

  function addFiles(files: FileList | File[]) {
    const picked = Array.from(files);
    if (picked.length === 0) return;
    const room = max - tilesRef.current.length;
    if (room <= 0) {
      toast.error(`You can add up to ${max} preview images.`);
      return;
    }
    const accepted = picked.slice(0, room);
    if (picked.length > room) {
      toast.error(`Only ${room} more preview image${room === 1 ? "" : "s"} can be added (max ${max}).`);
    }
    const newTiles: PreviewTile[] = [];
    for (const file of accepted) {
      const invalid = validateImageFile(file);
      newTiles.push({
        id: tileId(),
        file,
        localUrl: URL.createObjectURL(file),
        status: invalid ? "error" : "uploading",
        error: invalid ?? undefined,
      });
    }
    commit([...tilesRef.current, ...newTiles]);
    void uploadMany(newTiles.filter((tile) => tile.status === "uploading"));
  }

  function removeTile(id: string) {
    const tile = tilesRef.current.find((item) => item.id === id);
    if (tile?.localUrl) URL.revokeObjectURL(tile.localUrl);
    commit(tilesRef.current.filter((item) => item.id !== id));
  }

  function retryTile(tile: PreviewTile) {
    const invalid = tile.file ? validateImageFile(tile.file) : "No file to retry.";
    if (invalid) {
      toast.error(invalid);
      return;
    }
    commit(
      tilesRef.current.map((item) =>
        item.id === tile.id ? { ...item, status: "uploading" as const, error: undefined } : item,
      ),
    );
    void uploadTile(tile);
  }

  function addByUrl() {
    const urls = urlText
      .split(/[\n,]+/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (urls.length === 0) return;
    const valid = urls.filter((url) => /^https?:\/\/\S+$/i.test(url));
    if (valid.length !== urls.length) {
      toast.error("Some entries are not valid image URLs (must start with http:// or https://).");
      return;
    }
    const room = max - tilesRef.current.length;
    if (valid.length > room) {
      toast.error(`Only ${Math.max(room, 0)} more preview image${room === 1 ? "" : "s"} can be added (max ${max}).`);
      return;
    }
    commit([
      ...tilesRef.current,
      ...valid.map((url) => ({ id: tileId(), url, status: "done" as const })),
    ]);
    setUrlText("");
    setUrlOpen(false);
  }

  const full = tiles.length >= max;

  return (
    <div className="space-y-1.5">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-bold text-ink">{label}</span>
        <span className="text-xs font-bold text-slate-400">
          {tiles.length}/{max}
        </span>
      </span>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(event) => {
          if (event.target.files) addFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <div
        role="button"
        tabIndex={0}
        aria-label="Upload preview images"
        onClick={() => !full && inputRef.current?.click()}
        onKeyDown={(event) => {
          if ((event.key === "Enter" || event.key === " ") && !full) {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-4 transition sm:p-5 ${
          dragging
            ? "border-violet bg-violet/10"
            : "border-ink/15 bg-cream/60 hover:border-violet/50 hover:bg-violet/5"
        } ${full ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
      >
        {tiles.length === 0 ? (
          <span className="flex flex-col items-center gap-2 py-3 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet/10 text-violet">
              <Upload className="h-6 w-6" />
            </span>
            <span className="text-sm font-extrabold text-ink">
              Drop preview images here, or tap to upload
            </span>
            <span className="text-xs leading-5 text-slate-500">
              Select multiple images at once · PNG, JPG, WebP or GIF · up to {max} images
            </span>
          </span>
        ) : (
          <span className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {tiles.map((tile) => (
              <span
                key={tile.id}
                className="group relative block aspect-[4/3] overflow-hidden rounded-xl bg-white ring-1 ring-ink/10"
                onClick={(event) => event.stopPropagation()}
              >
                {/* Local/hosted preview URLs, plain img avoids remote-host config. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tile.localUrl || tile.url}
                  alt="Preview image"
                  className={`h-full w-full object-cover ${tile.status === "uploading" ? "opacity-60" : ""}`}
                />
                {tile.status === "uploading" && (
                  <span className="absolute inset-0 grid place-items-center bg-ink/35 text-white">
                    <LoaderCircle className="h-6 w-6 animate-spin" />
                  </span>
                )}
                {tile.status === "done" && (
                  <span className="absolute bottom-1.5 left-1.5 grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white shadow">
                    <Check className="h-3 w-3" />
                  </span>
                )}
                {tile.status === "error" && (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-red-600/70 p-1.5 text-center text-white">
                    <span className="line-clamp-3 text-[10px] font-bold leading-3.5">
                      {tile.error || "Upload failed"}
                    </span>
                    <button
                      type="button"
                      onClick={() => retryTile(tile)}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-red-600 shadow transition hover:scale-105"
                    >
                      <RotateCcw className="h-3 w-3" /> Retry
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  aria-label="Remove preview image"
                  onClick={() => removeTile(tile.id)}
                  className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-ink/70 text-white shadow transition hover:scale-110 hover:bg-coral"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
            {!full && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  inputRef.current?.click();
                }}
                className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-violet/40 bg-white/60 text-violet transition hover:border-violet hover:bg-violet/10"
              >
                <Plus className="h-6 w-6" />
                <span className="text-[11px] font-extrabold">Add more</span>
              </button>
            )}
          </span>
        )}
      </div>

      <span className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
        <button
          type="button"
          onClick={() => setUrlOpen((open) => !open)}
          className="inline-flex items-center gap-1 text-xs font-extrabold text-violet hover:underline"
        >
          <Link2 className="h-3.5 w-3.5" /> Add by URL
        </button>
        {uploading && (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> Uploading preview images…
          </span>
        )}
      </span>

      {urlOpen && (
        <span className="block space-y-2 rounded-2xl bg-cream/70 p-3 ring-1 ring-ink/10">
          <textarea
            value={urlText}
            onChange={(event) => setUrlText(event.target.value)}
            placeholder={"Paste image URLs, one per line\nhttps://…/preview-1.jpg"}
            rows={3}
            className="w-full rounded-xl border border-ink/10 bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:border-violet focus:ring-4 focus:ring-violet/10"
          />
          <button
            type="button"
            onClick={addByUrl}
            className="inline-flex items-center gap-1.5 rounded-full bg-violet px-4 py-2 text-[13px] font-extrabold text-white shadow-[0_10px_24px_rgba(108,76,241,0.28)] transition hover:-translate-y-0.5 hover:bg-violet/90"
          >
            <Plus className="h-4 w-4" /> Add URLs
          </button>
        </span>
      )}

      {hint && !error && <span className="block text-xs text-slate-500">{hint}</span>}
      {error && <span className="block text-xs font-semibold text-red-600">{error}</span>}
    </div>
  );
}
