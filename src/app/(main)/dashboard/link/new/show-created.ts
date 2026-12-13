/**
 * Shows a created link at once and refreshes the dashboard in the background: the refresh is a
 * separate request, and awaiting it held the dialog back by about two seconds. `show` gets a
 * promise that settles when the refresh is done and never rejects, so a failed refresh shows
 * nothing; await it before navigating to the dashboard so the new link is listed.
 */
export function showCreatedThenRevalidate(
  show: (revalidated: Promise<void>) => void,
  revalidate: () => Promise<void>,
): void {
  const revalidated = revalidate().then(
    () => undefined,
    () => undefined,
  );
  show(revalidated);
}
