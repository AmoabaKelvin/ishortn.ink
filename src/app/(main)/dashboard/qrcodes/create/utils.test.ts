import { describe, expect, it } from "bun:test";

import { destinationFromSearch, saveThenUpload } from "./utils";

describe("destinationFromSearch", () => {
  it("prefills a valid web address, adding https:// when the scheme is missing", () => {
    expect(destinationFromSearch("https://ishortn.ink/p/rosas-bakery")).toBe(
      "https://ishortn.ink/p/rosas-bakery",
    );
    expect(destinationFromSearch("example.com/menu")).toBe("https://example.com/menu");
  });

  it("ignores invalid values and other schemes", () => {
    for (const value of [
      "javascript:alert(1)",
      "data:text/html,hi",
      "mailto:a@example.com",
      "not a url",
      "word",
      `https://example.com/${"a".repeat(2100)}`,
    ]) {
      expect(destinationFromSearch(value)).toBeNull();
    }
  });

  it("ignores a missing or empty value", () => {
    expect(destinationFromSearch(null)).toBeNull();
    expect(destinationFromSearch("")).toBeNull();
  });
});

describe("saveThenUpload", () => {
  function deferred() {
    let resolve = () => {};
    let reject = (_err: Error) => {};
    const promise = new Promise<void>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  }

  it("saves the file before the upload resolves", async () => {
    const steps: string[] = [];
    const upload = deferred();
    const result = saveThenUpload({
      save: async () => {
        steps.push("save");
        return "png";
      },
      upload: (saved) => {
        steps.push(`upload ${saved}`);
        return upload.promise;
      },
      rollback: async () => steps.push("rollback"),
    });

    await Promise.resolve();
    await Promise.resolve();
    expect(steps).toEqual(["save", "upload png"]);

    upload.resolve();
    expect(await result).toEqual({ uploaded: true });
    expect(steps).toEqual(["save", "upload png"]);
  });

  it("retries a failed upload once", async () => {
    let attempts = 0;
    const result = await saveThenUpload({
      save: async () => "png",
      upload: async () => {
        attempts += 1;
        if (attempts === 1) throw new Error("network");
      },
      rollback: async () => {
        throw new Error("must not roll back");
      },
    });
    expect(result).toEqual({ uploaded: true });
    expect(attempts).toBe(2);
  });

  it("keeps the code when the upload fails after the file is saved", async () => {
    let attempts = 0;
    let rolledBack = false;
    const result = await saveThenUpload({
      save: async () => "png",
      upload: async () => {
        attempts += 1;
        throw new Error("network");
      },
      rollback: async () => {
        rolledBack = true;
      },
    });
    expect(result).toEqual({ uploaded: false });
    expect(attempts).toBe(2);
    expect(rolledBack).toBe(false);
  });

  it("rolls back when the file can't be made, and never uploads", async () => {
    let uploaded = false;
    let rolledBack = false;
    const result = saveThenUpload({
      save: async () => {
        throw new Error("canvas");
      },
      upload: async () => {
        uploaded = true;
      },
      rollback: async () => {
        rolledBack = true;
      },
    });
    expect(result).rejects.toThrow("canvas");
    await result.catch(() => {});
    expect(rolledBack).toBe(true);
    expect(uploaded).toBe(false);
  });
});
