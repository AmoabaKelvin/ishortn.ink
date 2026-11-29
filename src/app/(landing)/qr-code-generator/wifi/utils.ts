import { Paths } from "@/lib/constants/app";
import { encodeWifi, staticQrPayloadSchema } from "@/lib/qr-generator/payload";

import type { WifiSecurity } from "@/lib/qr-generator/payload";

export type WifiFields = {
  ssid: string;
  password: string;
  security: WifiSecurity;
  hidden: boolean;
};
export type WifiNetwork = WifiFields;
type WifiField = "ssid" | "password";

export const EMPTY_WIFI_FIELDS: WifiFields = {
  ssid: "",
  password: "",
  security: "WPA",
  hidden: false,
};

export const SECURITY_OPTIONS: { value: WifiSecurity; label: string }[] = [
  { value: "WPA", label: "WPA/WPA2/WPA3" },
  { value: "WEP", label: "WEP" },
  { value: "nopass", label: "None (open network)" },
];

// Shown before any input so the preview isn't blank. Never downloaded or carried into sign-up.
export const SAMPLE_SSID = "Cafe Guest";
export const SAMPLE_PASSWORD = "coffee2026";

export type WifiResult =
  | { kind: "sample"; network: WifiNetwork; encoded: string }
  | { kind: "ok"; network: WifiNetwork; encoded: string }
  | { kind: "invalid"; errors: Partial<Record<WifiField, string>> };

/**
 * What the preview encodes: the sample (with the chosen security and hidden setting) while the
 * name and password are empty, else the visitor's network once it passes the same schema as the
 * dashboard's Wi-Fi codes, with its error messages.
 */
export const buildWifi = (fields: WifiFields): WifiResult => {
  // With no security the password field is hidden, so whatever was typed in it is ignored.
  const password = fields.security === "nopass" ? "" : fields.password;
  if (fields.ssid === "" && password === "") {
    const network = {
      ...fields,
      ssid: SAMPLE_SSID,
      password: fields.security === "nopass" ? "" : SAMPLE_PASSWORD,
    };
    return { kind: "sample", network, encoded: encodeWifi(network) };
  }
  const parsed = staticQrPayloadSchema.safeParse({ ...fields, password, type: "wifi" });
  if (parsed.success && parsed.data.type === "wifi") {
    const { ssid, security, hidden } = parsed.data;
    const network = { ssid, password: parsed.data.password, security, hidden };
    return { kind: "ok", network, encoded: encodeWifi(network) };
  }
  const errors: Partial<Record<WifiField, string>> = {};
  for (const issue of parsed.error?.issues ?? []) {
    const field = issue.path[0];
    if ((field === "ssid" || field === "password") && !errors[field]) errors[field] = issue.message;
  }
  return { kind: "invalid", errors };
};

export const SIGN_HEADING_DEFAULT = "Scan to join our Wi-Fi";
export const SIGN_HEADING_MAX_LENGTH = 40;
export const SIGN_FOOTER = "Made with ishortn.ink";

export type SignText = { label: string; value: string };

/** The text lines under the code on the printable sign. */
export const signLines = (network: WifiNetwork, showPassword: boolean): SignText[] => {
  const lines = [{ label: "Network: ", value: network.ssid }];
  if (showPassword && network.security !== "nopass") {
    lines.push({ label: "Password: ", value: network.password });
  }
  return lines;
};

const WIFI_TOOL_UTM = "utm_source=ishortn_site&utm_medium=landing&utm_campaign=wifi-qr-generator";

/**
 * The dynamic QR code CTA: the dashboard's QR form when signed in, else sign-up with the tool's
 * UTM params only. Nothing typed on the page goes into the link.
 */
export const getWifiSignupHref = (signedIn: boolean | null): string =>
  signedIn ? "/dashboard/qrcodes/create" : `${Paths.Signup}?${WIFI_TOOL_UTM}`;
