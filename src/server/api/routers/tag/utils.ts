/** Tag names are stored lowercase, so "Marketing" and "marketing" are the same tag. */
export function normalizeTagName(name: string): string {
  return name.trim().toLowerCase();
}

/** Normalised, de-duplicated tag names in first-seen order, blanks dropped. */
export function normalizeTagNames(names: string[]): string[] {
  return [...new Set(names.map(normalizeTagName).filter(Boolean))];
}

/** The same set of tags once normalised, ignoring order and duplicates. */
export function sameTagNames(a: string[], b: string[]): boolean {
  const left = new Set(normalizeTagNames(a));
  const right = normalizeTagNames(b);
  return left.size === right.length && right.every((name) => left.has(name));
}
