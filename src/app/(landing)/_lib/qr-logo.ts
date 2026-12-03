import { defaultGeneratorState } from "@/lib/qr-generator/state";

import type { QRCodeGeneratorState } from "@/lib/qr-generator/types";

export const LOGO_TYPES = ["image/png", "image/jpeg"];
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

/** Why a logo can't be used, or null when it can. */
export const logoError = (file: { type: string; size: number }): string | null => {
  if (!LOGO_TYPES.includes(file.type)) return "Choose a PNG or JPEG logo.";
  if (file.size > LOGO_MAX_BYTES) return "Choose a logo under 2 MB.";
  return null;
};

const readDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

/**
 * The logo read in the browser and redrawn at most `maxEdge` pixels wide. Every SVG embeds it, so
 * a smaller copy keeps the files small; the logo only covers a quarter of the code.
 */
export const readLogo = async (file: File, maxEdge: number): Promise<string> => {
  const image = new Image();
  image.src = await readDataUrl(file);
  await image.decode();
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  // PNG keeps transparency; JPEG stays JPEG so photos don't grow.
  return file.type === "image/jpeg"
    ? canvas.toDataURL("image/jpeg", 0.92)
    : canvas.toDataURL("image/png");
};

/**
 * Generator state for one static code: plain square modules on white with a 4-module quiet zone.
 * A logo uses the dashboard's defaults (25% of the code, 4px padding, 8% radius) and switches the
 * code to error correction level H, as the dashboard renderer does.
 */
export const staticQrState = (
  content: string,
  darkColor: string,
  logoImage?: string,
): QRCodeGeneratorState => ({
  ...defaultGeneratorState(),
  text: content,
  seed: 0,
  margin: 4,
  pixelStyle: "square",
  markerFrame: "square",
  markerCenter: "square",
  darkColor,
  lightColor: "#ffffff",
  logoImage,
});

/** A black-on-white static code with `logoImage` in the middle. */
export const logoQrState = (content: string, logoImage: string): QRCodeGeneratorState =>
  staticQrState(content, "#000000", logoImage);
