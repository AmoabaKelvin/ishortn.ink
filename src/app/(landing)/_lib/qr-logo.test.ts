import { describe, expect, it } from "bun:test";

import { createQrInstance } from "@/lib/qr-generator/pixels";

import { LOGO_MAX_BYTES, logoError, logoQrState, staticQrState } from "./qr-logo";

const LOGO = "data:image/png;base64,AAAA";

describe("logoError", () => {
  it("accepts PNG and JPEG up to 2 MB", () => {
    expect(LOGO_MAX_BYTES).toBe(2 * 1024 * 1024);
    expect(logoError({ type: "image/png", size: LOGO_MAX_BYTES })).toBeNull();
    expect(logoError({ type: "image/jpeg", size: 1000 })).toBeNull();
  });

  it("rejects other types and files over 2 MB", () => {
    expect(logoError({ type: "image/gif", size: 1000 })).toBe("Choose a PNG or JPEG logo.");
    expect(logoError({ type: "image/svg+xml", size: 1000 })).toBe("Choose a PNG or JPEG logo.");
    expect(logoError({ type: "image/webp", size: 1000 })).toBe("Choose a PNG or JPEG logo.");
    expect(logoError({ type: "image/png", size: LOGO_MAX_BYTES + 1 })).toBe(
      "Choose a logo under 2 MB.",
    );
  });
});

describe("staticQrState", () => {
  it("draws plain modules with the dashboard's logo settings", () => {
    expect(staticQrState("https://a.com", "#1e3a8a", LOGO)).toMatchObject({
      text: "https://a.com",
      darkColor: "#1e3a8a",
      lightColor: "#ffffff",
      pixelStyle: "square",
      margin: 4,
      logoImage: LOGO,
      logoSize: 25,
      logoMargin: 4,
      logoBorderRadius: 8,
      seed: 0,
    });
  });
});

describe("logoQrState", () => {
  it("is the black-on-white static state with the logo passed through", () => {
    expect(logoQrState("https://a.com", LOGO)).toEqual(
      staticQrState("https://a.com", "#000000", LOGO),
    );
    expect(logoQrState("https://a.com", LOGO).logoImage).toBe(LOGO);
  });

  it("encodes at error correction level H", () => {
    const url = "https://example.com/menu/spring-2026?table=12";
    const state = logoQrState(url, LOGO);
    // The default state is level M; the logo alone switches it to H, which needs a bigger version.
    expect(state.ecc).toBe("M");
    const withLogo = createQrInstance(state);
    const levelM = createQrInstance({ ...state, logoImage: undefined });
    const levelH = createQrInstance({ ...state, logoImage: undefined, ecc: "H" });
    expect(levelM.version).toBeLessThan(withLogo.version);
    expect(withLogo.version).toBe(levelH.version);
  });
});
