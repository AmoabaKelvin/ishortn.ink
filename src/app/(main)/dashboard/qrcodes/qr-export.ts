import { canvasBytes } from "@/lib/qr-generator/export";
import { createQrPdf } from "@/lib/qr-generator/pdf";
import { toDataUri } from "@/lib/qr-generator/svg";

import type { QrPdfOptions } from "@/lib/qr-generator/pdf";
import type { QRCodeGeneratorState } from "@/lib/qr-generator/types";

// Browser-only: these draw on a canvas.

const LOGO_JPEG_SIZE = 512;

/** The logo cropped to a square over the light colour, as JPEG, which a PDF embeds unchanged. */
async function logoJpeg(src: string, lightColor: string): Promise<QrPdfOptions["logoJpeg"]> {
  const img = new Image();
  img.src = await toDataUri(src);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = LOGO_JPEG_SIZE;
  canvas.height = LOGO_JPEG_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.fillStyle = lightColor;
  ctx.fillRect(0, 0, LOGO_JPEG_SIZE, LOGO_JPEG_SIZE);
  // Cover-fit, matching the SVG's preserveAspectRatio="xMidYMid slice".
  const width = img.naturalWidth || LOGO_JPEG_SIZE;
  const height = img.naturalHeight || LOGO_JPEG_SIZE;
  const scale = LOGO_JPEG_SIZE / Math.min(width, height);
  ctx.drawImage(
    img,
    (LOGO_JPEG_SIZE - width * scale) / 2,
    (LOGO_JPEG_SIZE - height * scale) / 2,
    width * scale,
    height * scale,
  );
  const data = await canvasBytes(canvas, "image/jpeg", 0.92);
  return { data, width: LOGO_JPEG_SIZE, height: LOGO_JPEG_SIZE };
}

export async function buildQrPdf(
  state: QRCodeGeneratorState,
  options: Omit<QrPdfOptions, "logoJpeg">,
): Promise<Blob> {
  // A logo that can't be read is left out, as in the SVG.
  const logo = state.logoImage
    ? await logoJpeg(state.logoImage, state.lightColor).catch(() => null)
    : null;
  const pdf = createQrPdf(logo ? state : { ...state, logoImage: undefined }, {
    ...options,
    logoJpeg: logo,
  });
  return new Blob([pdf], { type: "application/pdf" });
}
