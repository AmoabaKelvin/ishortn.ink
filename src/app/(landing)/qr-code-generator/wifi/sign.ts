import { encode } from "uqr";

import {
  helveticaWidthEm,
  PDF_PRINTABLE_TEXT,
  pdfNumber as n,
  pdfStream,
  pdfString,
  serializePdf,
} from "@/lib/qr-generator/pdf";

// An A5 portrait sign, laid out in millimetres from the top-left corner. Text is sized with
// Helvetica's metrics, which Arial shares, so the PDF, the SVG preview and the PNG (drawn from the
// SVG) break and fit the same way.
export const SIGN_WIDTH_MM = 148;
export const SIGN_HEIGHT_MM = 210;
/** 300 dpi at A5. */
export const SIGN_PNG_SIZE = { width: 1748, height: 2480 } as const;

const CONTENT_WIDTH_MM = 120;
// Leaves room for a wider fallback font where neither Helvetica nor Arial is installed.
const FIT = 0.9;
const POINTS_PER_MM = 72 / 25.4;
/** The code's side, at least 8 cm so it scans from across a table or counter. */
export const SIGN_QR_SIZE_MM = 90;
const QR_TOP_MM = 46;
const FONT_FAMILY = "Helvetica, Arial, sans-serif";

type TextLine = { parts: { text: string; bold: boolean }[]; baseline: number; size: number };

export type SignLayout = {
  modules: boolean[][];
  qr: { x: number; y: number; size: number };
  lines: TextLine[];
};

/** A line under the code: a regular label followed by a bold value. Either may be empty. */
export type SignText = { label: string; value: string };

export type SignContent = {
  /** What the code encodes. */
  encoded: string;
  heading: string;
  /** A regular-weight line between the heading and the code; the heading moves up to make room. */
  subheading?: string;
  lines: SignText[];
  footer: string;
};

/** The code's modules, without a quiet zone (the white page around it is one). */
export const qrModules = (encoded: string): boolean[][] =>
  encode(encoded, { ecc: "M", border: 0 }).data;

const widthEm = (line: TextLine) =>
  line.parts.reduce((total, part) => total + helveticaWidthEm(part.text, part.bold), 0);

/** A line at `maxPt`, shrunk until it fits the content width. Sizes are in millimetres. */
const fitted = (parts: TextLine["parts"], baseline: number, maxPt: number): TextLine => {
  const line = { parts, baseline, size: maxPt / POINTS_PER_MM };
  const width = widthEm(line);
  if (width > 0) line.size = Math.min(line.size, (CONTENT_WIDTH_MM * FIT) / width);
  return line;
};

export const layoutSign = (content: SignContent): SignLayout => {
  const lines: TextLine[] = [];
  const heading = content.heading.trim();
  const subheading = content.subheading?.trim();
  if (heading) lines.push(fitted([{ text: heading, bold: true }], subheading ? 22 : 30, 26));
  if (subheading) lines.push(fitted([{ text: subheading, bold: false }], 33, 18));
  content.lines.forEach((line, i) => {
    lines.push(
      fitted(
        [
          { text: line.label, bold: false },
          { text: line.value, bold: true },
        ],
        154 + i * 12,
        18,
      ),
    );
  });
  lines.push(fitted([{ text: content.footer, bold: false }], 196, 9));
  return {
    modules: qrModules(content.encoded),
    qr: { x: (SIGN_WIDTH_MM - SIGN_QR_SIZE_MM) / 2, y: QR_TOP_MM, size: SIGN_QR_SIZE_MM },
    lines,
  };
};

/** Every printed string, for the PDF's standard-font check. */
export const signTexts = (content: SignContent): string[] => [
  content.heading,
  content.subheading ?? "",
  content.footer,
  ...content.lines.flatMap((line) => [line.label, line.value]),
];

/**
 * Whether the PDF can print the sign: its standard fonts only cover Latin-1, and leaving a
 * character out of a network name, password or business name would print the wrong one. The PNG
 * covers the rest.
 */
export const canPrintPdf = (content: SignContent): boolean =>
  signTexts(content).every((text) => PDF_PRINTABLE_TEXT.test(text.normalize("NFC")));

/** Horizontal runs of dark modules per row, as [row, start, length]. */
const darkRuns = (modules: boolean[][]): [number, number, number][] => {
  const runs: [number, number, number][] = [];
  modules.forEach((row, y) => {
    let start = -1;
    for (let x = 0; x <= row.length; x++) {
      if (row[x] && start < 0) start = x;
      else if (!row[x] && start >= 0) {
        runs.push([y, start, x - start]);
        start = -1;
      }
    }
  });
  return runs;
};

const escapeXml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The sign as a standalone SVG, `width` by `height` in px (the viewBox is in millimetres). */
export const signSvg = (
  layout: SignLayout,
  size: { width: number; height: number } = SIGN_PNG_SIZE,
): string => {
  const unit = layout.qr.size / (layout.modules.length || 1);
  const path = darkRuns(layout.modules)
    .map(([y, x, length]) => `M${x} ${y}h${length}v1h-${length}z`)
    .join("");
  const text = layout.lines
    .map((line) => {
      const spans = line.parts
        .map(
          (part) => `<tspan font-weight="${part.bold ? 700 : 400}">${escapeXml(part.text)}</tspan>`,
        )
        .join("");
      return `<text x="${SIGN_WIDTH_MM / 2}" y="${line.baseline}" font-size="${n(line.size)}" text-anchor="middle" xml:space="preserve" style="white-space:pre">${spans}</text>`;
    })
    .join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIGN_WIDTH_MM} ${SIGN_HEIGHT_MM}" width="${size.width}" height="${size.height}">`,
    `<rect width="${SIGN_WIDTH_MM}" height="${SIGN_HEIGHT_MM}" fill="#fff"/>`,
    `<path fill="#000" shape-rendering="crispEdges" transform="translate(${n(layout.qr.x)} ${n(layout.qr.y)}) scale(${n(unit)})" d="${path}"/>`,
    `<g fill="#000" font-family="${FONT_FAMILY}">${text}</g>`,
    "</svg>",
  ].join("");
};

/**
 * The sign as a one-page A5 vector PDF in the standard Helvetica fonts. Only call it when
 * `canPrintPdf` holds for the content.
 */
export const signPdf = (layout: SignLayout): Uint8Array => {
  const pt = (mm: number) => mm * POINTS_PER_MM;
  const pageHeight = pt(SIGN_HEIGHT_MM);
  const unit = pt(layout.qr.size) / (layout.modules.length || 1);

  let content = "0 g\n";
  // Module units, y flipped: row 0 is the top of the code.
  content += `q\n${n(unit)} 0 0 ${n(-unit)} ${n(pt(layout.qr.x))} ${n(pageHeight - pt(layout.qr.y))} cm\n`;
  for (const [y, x, length] of darkRuns(layout.modules)) content += `${x} ${y} ${length} 1 re\n`;
  content += "f\nQ\n";

  for (const line of layout.lines) {
    const size = pt(line.size);
    const x = (pt(SIGN_WIDTH_MM) - widthEm(line) * size) / 2;
    content += `BT\n${n(x)} ${n(pageHeight - pt(line.baseline))} Td\n`;
    // Each Tj advances the text position, so the bold value follows its label.
    for (const part of line.parts) {
      const text = part.text.normalize("NFC");
      if (text) content += `/${part.bold ? "F2" : "F1"} ${n(size)} Tf\n${pdfString(text)} Tj\n`;
    }
    content += "ET\n";
  }

  const encoder = new TextEncoder();
  const text = (value: string) => [encoder.encode(value)];
  const font = (name: string) =>
    text(`<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`);
  const objects: Uint8Array[][] = [];
  objects[1] = text("<< /Type /Catalog /Pages 2 0 R >>");
  objects[2] = text("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  objects[3] = text(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(pt(SIGN_WIDTH_MM))} ${n(pageHeight)}] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>`,
  );
  objects[4] = pdfStream(content);
  objects[5] = font("Helvetica");
  objects[6] = font("Helvetica-Bold");
  return serializePdf(objects);
};

/** Draws the sign's SVG on a canvas at 300 dpi. Browser only. */
export const renderSignPng = async (svg: string): Promise<Blob> => {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = SIGN_PNG_SIZE.width;
  canvas.height = SIGN_PNG_SIZE.height;
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Canvas export failed");
  return blob;
};
