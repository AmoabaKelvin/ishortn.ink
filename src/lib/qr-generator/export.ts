import { createZip } from "@/lib/utils/zip";

import { generateQRCode } from "./generate";
import { createQrInstance } from "./pixels";
import { generateQRCodeSvg, toDataUri } from "./svg";

import type { QRCodeGeneratorState } from "./types";
import type { ZipEntry } from "@/lib/utils/zip";

// Browser-only: these draw on a canvas.

export async function canvasBytes(canvas: HTMLCanvasElement, type: string, quality?: number) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  if (!blob) throw new Error("Canvas export failed");
  return new Uint8Array(await blob.arrayBuffer());
}

/** Reads each distinct logo once; a logo that can't be read is left out of the code. */
function logoReader() {
  const cache = new Map<string, Promise<string | undefined>>();
  return (src: string | undefined) => {
    if (!src) return Promise.resolve(undefined);
    let logo = cache.get(src);
    if (!logo) {
      logo = toDataUri(src).catch(() => undefined);
      cache.set(src, logo);
    }
    return logo;
  };
}

/**
 * The code as PNG bytes, `state.scale` pixels per module. With `size`, the code is drawn at the
 * smallest whole-pixel scale that covers `size` and then resampled to exactly `size` pixels, so
 * modules stay sharp-edged and evenly sized.
 */
export async function renderQrPng(state: QRCodeGeneratorState, size?: number) {
  const canvas = document.createElement("canvas");
  if (!size) {
    await generateQRCode(canvas, state);
    return canvasBytes(canvas, "image/png");
  }
  const modules = createQrInstance(state).size + state.margin * 2;
  await generateQRCode(canvas, { ...state, scale: Math.ceil(size / modules) });
  if (canvas.width === size) return canvasBytes(canvas, "image/png");
  const out = document.createElement("canvas");
  out.width = size;
  out.height = size;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(canvas, 0, 0, size, size);
  return canvasBytes(out, "image/png");
}

export type QrZipItem = {
  /** File name without extension, unique within the archive (see `qrZipBaseNames`). */
  name: string;
  /** Null for legacy codes without a link: they get their stored PNG only. */
  state: QRCodeGeneratorState | null;
  /** The code's stored PNG, when it has one; otherwise the PNG is drawn from `state`. */
  storedPng?: () => Promise<Uint8Array>;
};

/** A ZIP with an SVG and a PNG per code. Codes are drawn one at a time to bound canvas memory. */
export async function buildQrZip(
  items: QrZipItem[],
  {
    extraEntries = [],
    pngSize,
    onProgress,
  }: {
    /** Files added after the images, such as an index. */
    extraEntries?: ZipEntry[];
    /** Width and height of each drawn PNG; by default `state.scale` pixels per module. */
    pngSize?: number;
    /** Called with the number of codes drawn so far. */
    onProgress?: (done: number) => void;
  } = {},
): Promise<Blob> {
  const readLogo = logoReader();
  const encoder = new TextEncoder();
  const entries: ZipEntry[] = [];

  for (const [index, item] of items.entries()) {
    const logoImage = item.state ? await readLogo(item.state.logoImage) : undefined;
    const state = item.state ? { ...item.state, logoImage } : null;
    if (state) {
      entries.push({ name: `${item.name}.svg`, data: encoder.encode(generateQRCodeSvg(state)) });
    }
    const png = item.storedPng
      ? await item.storedPng().catch(() => (state ? renderQrPng(state, pngSize) : null))
      : state
        ? await renderQrPng(state, pngSize)
        : null;
    if (png) entries.push({ name: `${item.name}.png`, data: png });
    onProgress?.(index + 1);
  }

  if (entries.length === 0) throw new Error("No QR code images to download");
  return new Blob([createZip([...entries, ...extraEntries])], { type: "application/zip" });
}
