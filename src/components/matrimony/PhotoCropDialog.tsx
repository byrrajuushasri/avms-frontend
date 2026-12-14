"use client";

import { useEffect, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";

/*
 * Matrimony profile photo: the same checks and square crop the biodata
 * registration form uses (JPG/PNG/WEBP, up to 5 MB, at least 256 × 256,
 * saved as a 512 × 512 JPEG).
 */

export const MATRIMONY_PHOTO_MAX_SIZE = 5 * 1024 * 1024;
export const MATRIMONY_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MIN_PHOTO_SIDE = 256;
const CROPPED_PHOTO_SIZE = 512;

/**
 * Checks a chosen file. Resolves to an object URL for the crop dialog, or
 * to an error message to show the user. The caller revokes the URL.
 */
export async function openMatrimonyPhoto(
  file: File
): Promise<{ url: string } | { error: string }> {
  if (!MATRIMONY_PHOTO_TYPES.includes(file.type)) {
    return { error: "Only JPG, PNG, and WEBP photos are allowed." };
  }
  if (file.size > MATRIMONY_PHOTO_MAX_SIZE) {
    return { error: "Photo must be 5 MB or smaller." };
  }

  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
  } catch {
    URL.revokeObjectURL(url);
    return { error: "This photo could not be opened. Choose another image." };
  }
  if (
    image.naturalWidth < MIN_PHOTO_SIDE ||
    image.naturalHeight < MIN_PHOTO_SIDE
  ) {
    URL.revokeObjectURL(url);
    return { error: "Photo must be at least 256 × 256 pixels." };
  }
  return { url };
}

async function createCroppedPhoto(
  imageSource: string,
  cropArea: Area
): Promise<Blob> {
  const image = new Image();
  image.src = imageSource;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = CROPPED_PHOTO_SIZE;
  canvas.height = CROPPED_PHOTO_SIZE;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Your browser could not prepare the cropped photo.");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(
    image,
    cropArea.x,
    cropArea.y,
    cropArea.width,
    cropArea.height,
    0,
    0,
    canvas.width,
    canvas.height
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Your browser could not create the cropped photo."));
      },
      "image/jpeg",
      0.9
    );
  });
}

export default function PhotoCropDialog({
  imageSrc,
  onCancel,
  onCropped,
  onError,
}: {
  /** Object URL from openMatrimonyPhoto. The caller revokes it after closing. */
  imageSrc: string;
  onCancel: () => void;
  onCropped: (file: File) => void;
  onError: (message: string) => void;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, saving]);

  const handleUse = async () => {
    if (!area || saving) return;
    setSaving(true);
    try {
      const blob = await createCroppedPhoto(imageSrc, area);
      onCropped(
        new File([blob], "matrimony-photo.jpg", {
          type: "image/jpeg",
          lastModified: Date.now(),
        })
      );
    } catch (error) {
      onError(
        error instanceof Error
          ? error.message
          : "Unable to crop this photo. Please try another image."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onClick={() => {
        if (!saving) onCancel();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="matrimony-photo-crop-title"
        className="w-full max-w-xl rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="matrimony-photo-crop-title"
          className="text-lg font-bold text-gray-900"
        >
          Crop the profile photo
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Drag and zoom to frame the photo. It will be saved as a square
          512 × 512 image.
        </p>

        <div className="relative mt-4 h-[min(60vh,24rem)] overflow-hidden rounded-xl bg-gray-900">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={1}
            minZoom={1}
            maxZoom={3}
            cropShape="rect"
            showGrid
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, pixels) => setArea(pixels)}
          />
        </div>

        <div className="mt-4 flex items-center gap-3 text-sm text-gray-700">
          <span className="shrink-0 font-medium">Zoom</span>
          <button
            type="button"
            aria-label="Zoom out"
            disabled={saving || zoom <= 1}
            onClick={() =>
              setZoom((current) => Math.max(1, Number((current - 0.1).toFixed(2))))
            }
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-lg font-semibold disabled:opacity-40"
          >
            -
          </button>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            aria-label="Zoom profile photo"
            className="w-full accent-[#8B1E3F]"
          />
          <span className="w-12 shrink-0 text-center text-xs text-gray-500">
            {zoom.toFixed(1)}x
          </span>
          <button
            type="button"
            aria-label="Zoom in"
            disabled={saving || zoom >= 3}
            onClick={() =>
              setZoom((current) => Math.min(3, Number((current + 0.1).toFixed(2))))
            }
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-lg font-semibold disabled:opacity-40"
          >
            +
          </button>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || !area}
            onClick={() => void handleUse()}
            className="rounded-xl bg-gradient-to-r from-[#8B1E3F] to-[#d81b60] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Cropping..." : "Use This Photo"}
          </button>
        </div>
      </section>
    </div>
  );
}
