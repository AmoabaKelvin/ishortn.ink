import { describe, expect, it } from "bun:test";

import { encodeWifi } from "@/lib/qr-generator/payload";

import {
  buildWifi,
  EMPTY_WIFI_FIELDS,
  getWifiSignupHref,
  SAMPLE_PASSWORD,
  SAMPLE_SSID,
  signLines,
} from "./utils";

import type { WifiFields } from "./utils";

const fields = (patch: Partial<WifiFields>): WifiFields => ({ ...EMPTY_WIFI_FIELDS, ...patch });

describe("buildWifi", () => {
  it("encodes WPA, WEP, open and hidden networks with the dashboard's encoder", () => {
    const cases: WifiFields[] = [
      fields({ ssid: "Home", password: "secret123" }),
      fields({ ssid: "Old router", password: "abcde", security: "WEP" }),
      fields({ ssid: "Open Cafe", security: "nopass" }),
      fields({ ssid: "Back office", password: "hunter22", hidden: true }),
    ];
    for (const input of cases) {
      const result = buildWifi(input);
      expect(result.kind).toBe("ok");
      if (result.kind === "ok") expect(result.encoded).toBe(encodeWifi(input));
    }
    expect(buildWifi(cases[2]!)).toMatchObject({
      encoded: "WIFI:T:nopass;S:Open Cafe;P:;H:false;;",
    });
    expect(buildWifi(cases[3]!)).toMatchObject({
      encoded: "WIFI:T:WPA;S:Back office;P:hunter22;H:true;;",
    });
  });

  it("escapes the characters the Wi-Fi format reserves", () => {
    const result = buildWifi(fields({ ssid: 'My;Net, "x"', password: 'a:b\\c;d,e"f' }));
    expect(result).toMatchObject({
      kind: "ok",
      encoded: 'WIFI:T:WPA;S:My\\;Net\\, \\"x\\";P:a\\:b\\\\c\\;d\\,e\\"f;H:false;;',
    });
  });

  it("ignores a typed password once security is None", () => {
    const result = buildWifi(fields({ ssid: "Lobby", password: "leftover", security: "nopass" }));
    expect(result).toMatchObject({ kind: "ok", encoded: "WIFI:T:nopass;S:Lobby;P:;H:false;;" });
    if (result.kind === "ok") expect(result.network.password).toBe("");
  });

  it("shows the sample until something is typed, and never as the visitor's network", () => {
    const sample = buildWifi(EMPTY_WIFI_FIELDS);
    expect(sample.kind).toBe("sample");
    expect(sample).toMatchObject({
      encoded: encodeWifi({
        ssid: SAMPLE_SSID,
        password: SAMPLE_PASSWORD,
        security: "WPA",
        hidden: false,
      }),
    });
    // Picking a security type or ticking hidden alone isn't input.
    expect(buildWifi(fields({ security: "nopass", hidden: true }))).toMatchObject({
      kind: "sample",
      encoded: `WIFI:T:nopass;S:${SAMPLE_SSID};P:;H:true;;`,
    });
    // A password with no name is the visitor's input, so it's validated, not swapped for the sample.
    expect(buildWifi(fields({ password: "secret123" }))).toEqual({
      kind: "invalid",
      errors: { ssid: "Enter the network name" },
    });
  });

  it("uses the schema's messages", () => {
    expect(buildWifi(fields({ ssid: "x".repeat(33) }))).toMatchObject({
      errors: { ssid: "Network names are at most 32 characters" },
    });
    expect(buildWifi(fields({ ssid: "Home", password: "p".repeat(64) }))).toMatchObject({
      errors: { password: "Wi-Fi passwords are at most 63 characters" },
    });
    expect(buildWifi(fields({ ssid: "Home" }))).toEqual({
      kind: "invalid",
      errors: { password: "Enter the network password, or set security to None" },
    });
  });
});

describe("signLines", () => {
  const network = { ssid: "Cafe", password: "pw", security: "WPA", hidden: false } as const;

  it("prints the password only when asked and when there is one", () => {
    expect(signLines(network, true)).toEqual([
      { label: "Network: ", value: "Cafe" },
      { label: "Password: ", value: "pw" },
    ]);
    expect(signLines(network, false)).toEqual([{ label: "Network: ", value: "Cafe" }]);
    expect(signLines({ ...network, security: "nopass", password: "" }, true)).toHaveLength(1);
  });
});

describe("getWifiSignupHref", () => {
  it("goes to the QR form when signed in, else sign-up with the tool's UTM params", () => {
    expect(getWifiSignupHref(true)).toBe("/dashboard/qrcodes/create");
    const href = getWifiSignupHref(false);
    expect(href).toContain("utm_source=ishortn_site&utm_medium=landing");
    expect(href).toContain("utm_campaign=wifi-qr-generator");
    expect(getWifiSignupHref(null)).toBe(href);
  });
});
