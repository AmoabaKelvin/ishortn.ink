/**
 * Whether the alias field may be overwritten (cleared when the URL changes, or filled with the
 * first AI suggestion). Only an empty field or one still holding an unedited suggestion is ours to
 * replace; anything else is what the user typed and stays.
 */
export function canReplaceAlias(alias: string | undefined, suggestions: readonly string[]) {
  return !alias || suggestions.includes(alias);
}

/**
 * The next suggestion index when cycling. `-1` means the field holds the user's own text, so the
 * first step lands on the first ("up") or last ("down") suggestion.
 */
export function nextAliasIndex(index: number, length: number, direction: "up" | "down") {
  if (direction === "up") return (index + 1) % length;
  if (index < 0) return length - 1;
  return (index - 1 + length) % length;
}
