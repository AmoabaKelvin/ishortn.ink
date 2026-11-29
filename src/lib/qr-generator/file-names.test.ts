import { describe, expect, test } from "bun:test";

import { qrCodeFileName, qrZipBaseNames } from "./file-names";

describe("qrCodeFileName", () => {
  test("slugifies the title", () => {
    expect(qrCodeFileName("Summer Menu 2026!")).toBe("summer-menu-2026.png");
    expect(qrCodeFileName("  Café  Flyer ")).toBe("cafe-flyer.png");
  });

  test("falls back when nothing survives", () => {
    expect(qrCodeFileName("")).toBe("qr-code.png");
    expect(qrCodeFileName(null)).toBe("qr-code.png");
    expect(qrCodeFileName("🎉🎉")).toBe("qr-code.png");
  });

  test("caps long titles without a trailing hyphen", () => {
    const name = qrCodeFileName(`${"a".repeat(79)} b`);
    expect(name).toBe(`${"a".repeat(79)}.png`);
  });
});

describe("qrZipBaseNames", () => {
  test("names files by alias", () => {
    expect(qrZipBaseNames([{ alias: "spring-sale" }, { alias: "Menu_2026" }])).toEqual([
      "spring-sale",
      "Menu_2026",
    ]);
  });

  test("replaces characters file systems reject and keeps letters in other scripts", () => {
    expect(qrZipBaseNames([{ alias: "a/b:c" }, { alias: "café" }, { alias: "..hidden" }])).toEqual([
      "a-b-c",
      "café",
      "hidden",
    ]);
  });

  test("numbers repeats, ignoring case", () => {
    expect(
      qrZipBaseNames([
        { alias: "promo" },
        { alias: "Promo" },
        { alias: "promo-2" },
        { alias: "promo" },
      ]),
    ).toEqual(["promo", "Promo-2", "promo-2-2", "promo-3"]);
  });

  test("falls back to the title for codes without a link", () => {
    expect(qrZipBaseNames([{ alias: null, title: "Table 4" }, { title: null }])).toEqual([
      "table-4",
      "qr-code",
    ]);
  });
});
