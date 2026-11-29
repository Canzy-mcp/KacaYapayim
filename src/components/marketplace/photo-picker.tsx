"use client";

import { useState } from "react";
import { input } from "./ui";

const max = 5;

// Shrinks a phone photo before upload (server actions accept 6 MB per request). Falls back to the original file.
async function shrink(file: File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch { return file; }
}

export function PhotoPicker({ remaining = max }: { remaining?: number }) {
  const [error, setError] = useState("");
  const limit = Math.max(0, Math.min(max, remaining));
  return <div className="grid gap-1.5 text-sm font-medium">
    <label htmlFor="request-photos">Fotoğraf <span className="font-normal text-ink-2">(isteğe bağlı, en fazla {limit})</span></label>
    <input id="request-photos" type="file" name="photos" multiple accept="image/jpeg,image/png,image/webp" className={`${input} file:mr-3 file:rounded-lg file:border-0 file:bg-canvas file:px-3 file:py-1.5 file:text-sm file:font-semibold`}
      disabled={limit === 0}
      onChange={async (event) => {
        const field = event.currentTarget;
        const picked = Array.from(field.files ?? []);
        setError("");
        if (picked.length > limit) { setError(`En fazla ${limit} fotoğraf ekleyebilirsin.`); field.value = ""; return; }
        const files = await Promise.all(picked.map(shrink));
        if (files.reduce((sum, file) => sum + file.size, 0) > 5.5 * 1024 * 1024) { setError("Fotoğraflar toplamda çok büyük. Daha az veya daha küçük fotoğraf seç."); field.value = ""; return; }
        const transfer = new DataTransfer();
        files.forEach((file) => transfer.items.add(file));
        field.files = transfer.files;
      }} />
    <p className="font-normal text-ink-2">JPG, PNG veya WebP. Ustalar ilanını açınca fotoğrafları görür; yüz veya kimlik bilgisi içeren kareleri ekleme.</p>
    {error && <p role="alert" className="text-danger-ink">{error}</p>}
  </div>;
}
