"use client";

import { Globe, ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { getLinkPreview, uploadImage } from "@/app/actions/admin";

const MAX_WIDTH = 1600;

/** Downscale to at most 1600px wide and re-encode as JPEG in the browser. */
async function toJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That file isn't a valid image. Please choose a JPG, PNG or WebP.");
  });
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser can't process images.");
  ctx.fillStyle = "#fff"; // transparent PNG areas would otherwise turn black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't process the image."))), "image/jpeg", 0.85),
  );
}

const isHttp = (value: string) => /^https?:\/\/\S+\.\S+/.test(value.trim());

/**
 * Image input for collection forms: upload a file, paste an image URL, or
 * paste a website link to use its preview image. With `previewFrom`, filling
 * in that URL field (e.g. Live URL) also fills an empty cover automatically.
 * The value is submitted with the form, so the item is only updated on save.
 */
export function ImageField({
  id,
  name,
  defaultValue,
  placeholder,
  previewFrom,
}: {
  id: string;
  name: string;
  defaultValue: string;
  placeholder?: string;
  previewFrom?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(defaultValue);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  // Links already resolved, so blurring the field again doesn't refetch.
  const resolved = useRef(new Set<string>(defaultValue ? [defaultValue] : []));
  // Whether the current cover came from the Live URL preview (safe to replace).
  const auto = useRef(false);

  function preview(link: string, fromSource: boolean) {
    setError(undefined);
    startTransition(async () => {
      const res = await getLinkPreview(link);
      if (res.error) return setError(res.error);
      if (!res.url) return;
      resolved.current.add(res.url);
      auto.current = fromSource;
      setUrl(res.url);
    });
  }

  function previewFromSource() {
    const source = rootRef.current?.closest("form")?.elements.namedItem(previewFrom ?? "");
    const link = source instanceof HTMLInputElement ? source.value.trim() : "";
    if (!isHttp(link)) return setError("Enter a Live URL first.");
    preview(link, true);
  }

  // Auto-fill an empty (or auto-filled) cover when the Live URL is entered.
  useEffect(() => {
    if (!previewFrom) return;
    const form = rootRef.current?.closest("form");
    const onChange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (target.name !== previewFrom || !isHttp(target.value)) return;
      const cover = form?.elements.namedItem(name);
      if (cover instanceof HTMLInputElement && cover.value.trim() && !auto.current) return;
      preview(target.value.trim(), true);
    };
    form?.addEventListener("change", onChange);
    return () => form?.removeEventListener("change", onChange);
  }, [previewFrom, name]);

  // A website typed into the cover field resolves to its preview image.
  function onLinkCommit() {
    const link = url.trim();
    if (!isHttp(link) || resolved.current.has(link)) return;
    resolved.current.add(link);
    preview(link, false);
  }

  function onFile(file: File | undefined) {
    if (!file) return;
    setError(undefined);
    if (!file.type.startsWith("image/")) return setError("Please choose an image file.");
    startTransition(async () => {
      try {
        const form = new FormData();
        form.append("file", await toJpeg(file), "image.jpg");
        const res = await uploadImage(form);
        if (res.error) setError(res.error);
        else if (res.url) {
          auto.current = false;
          setUrl(res.url);
        }
      } catch (err) {
        setError((err as Error).message);
      } finally {
        if (inputRef.current) inputRef.current.value = "";
      }
    });
  }

  return (
    <div ref={rootRef} className="space-y-3">
      <div className="relative flex aspect-video w-full max-w-sm items-center justify-center overflow-hidden rounded-xl border border-line bg-bg">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="Cover preview" className="size-full object-cover" />
        ) : (
          <ImageIcon className="size-8 text-dim" />
        )}
        {pending && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
        >
          <Upload className="size-4" /> {url ? "Replace image" : "Upload image"}
        </button>
        {previewFrom && (
          <button
            type="button"
            disabled={pending}
            onClick={previewFromSource}
            className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm hover:bg-slate-100 disabled:opacity-60"
          >
            <Globe className="size-4" /> Use Live URL preview
          </button>
        )}
        {url && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              auto.current = false;
              setUrl("");
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            <Trash2 className="size-4" /> Remove
          </button>
        )}
      </div>
      <input
        id={id}
        name={name}
        type="text"
        inputMode="url"
        value={url}
        onChange={(e) => {
          auto.current = false;
          setUrl(e.target.value);
        }}
        onBlur={onLinkCommit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onLinkCommit();
          }
        }}
        placeholder={placeholder}
        className="input"
      />
      <p className="text-xs text-dim">
        Upload a JPG, PNG or WebP, or paste a link. A website link uses that site&apos;s preview image. Saved when you save the project.
      </p>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
    </div>
  );
}
