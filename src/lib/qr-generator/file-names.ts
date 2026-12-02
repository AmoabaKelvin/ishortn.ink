export function qrCodeFileName(title: string | null | undefined, extension = "png") {
  const slug = (title ?? "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
  return `${slug || "qr-code"}.${extension}`;
}

/**
 * File names (without extension) for codes in a ZIP: the short link's alias, or the title for
 * codes without a link. Characters file systems reject become hyphens, and repeats (the same
 * alias on two domains, or names differing only in case) get a numbered suffix.
 */
export function qrZipBaseNames(
  codes: { alias?: string | null; title?: string | null }[],
): string[] {
  const used = new Set<string>();
  return codes.map((code) => {
    const fromAlias = (code.alias ?? "")
      .normalize("NFC")
      .replace(/[^\p{L}\p{N}._-]+/gu, "-")
      .replace(/^[-.]+|[-.]+$/g, "")
      .slice(0, 100);
    const base = fromAlias || qrCodeFileName(code.title).replace(/\.png$/, "");
    let name = base;
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base}-${n}`;
    used.add(name.toLowerCase());
    return name;
  });
}
