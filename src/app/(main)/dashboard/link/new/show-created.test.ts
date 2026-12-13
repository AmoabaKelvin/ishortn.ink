import { describe, expect, test } from "bun:test";

import { showCreatedThenRevalidate } from "./show-created";

describe("showCreatedThenRevalidate", () => {
  test("shows the link without waiting on the revalidation", async () => {
    let finishRevalidation = () => {};
    const shown: Promise<void>[] = [];

    showCreatedThenRevalidate(
      (revalidated) => shown.push(revalidated),
      () => new Promise<void>((resolve) => (finishRevalidation = resolve)),
    );

    expect(shown).toHaveLength(1);
    let revalidationDone = false;
    void shown[0]?.then(() => (revalidationDone = true));
    await Promise.resolve();
    expect(revalidationDone).toBe(false);

    finishRevalidation();
    await shown[0];
    expect(revalidationDone).toBe(true);
  });

  test("a failed revalidation settles without an error", async () => {
    const shown: Promise<void>[] = [];
    showCreatedThenRevalidate(
      (revalidated) => shown.push(revalidated),
      () => Promise.reject(new Error("network")),
    );

    expect(shown).toHaveLength(1);
    expect(await shown[0]).toBeUndefined();
  });
});
