const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/**
 * A standalone .svg file from the markup of an inline `<svg>`. Inline SVG in HTML doesn't need the
 * namespace, but a file without it opens as plain XML instead of an image.
 */
export const toSvgFile = (markup: string): string => {
  const svg = /^<svg\b[^>]*\sxmlns=/.test(markup)
    ? markup
    : markup.replace(/^<svg\b/, `<svg xmlns="${SVG_NAMESPACE}"`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`;
};

export const svgDataUri = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Downloads `blob` as `fileName`. Browser only. */
export const saveBlob = (blob: Blob, fileName: string) => {
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = fileName;
  a.click();
  // Revoke on the next tick so the browser has started the download.
  setTimeout(() => URL.revokeObjectURL(href), 0);
};
