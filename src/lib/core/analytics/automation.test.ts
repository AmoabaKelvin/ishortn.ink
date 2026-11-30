import { describe, expect, test } from "bun:test";

import { type AutomationReason, classifyAutomation } from "./automation";
import { parseDeviceDetails } from "./visitor";

const UA = {
  chromeDesktop:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  headlessChrome:
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0.6099.71 Safari/537.36",
  mobileSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1",
  instagramIos:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 307.0.2.24.103 (iPhone15,3; iOS 17_1; en_US; en; scale=3.00; 1290x2796; 532277823)",
  instagramAndroid:
    "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A.230901.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/118.0.5993.111 Mobile Safari/537.36 Instagram 307.0.0.34.111 Android (33/13; 420dpi; 1080x2205; Google/google; Pixel 7; panther; panther; en_US; 532277821)",
  facebookIos:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/443.0.0.32.108;FBBV/540658032;FBDV/iPhone14,2;FBMD/iPhone;FBSN/iOS;FBSV/17.1.2;FBSS/3;FBID/phone;FBLC/en_US;FBOP/5;FBRV/543037452]",
  facebookAndroid:
    "Mozilla/5.0 (Linux; Android 13; SM-S918B Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/119.0.6045.163 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/443.0.0.23.229;]",
  androidWebView:
    "Mozilla/5.0 (Linux; Android 14; SM-A546B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.6099.144 Mobile Safari/537.36",
};

// Classifies a user agent with the fields the consumer receives: parsed as describeVisitor does.
async function classify(userAgent: string) {
  const { browser, os } = await parseDeviceDetails(new Headers({ "user-agent": userAgent }));
  return classifyAutomation({ userAgent, browser, os });
}

describe("classifyAutomation", () => {
  const automated: Array<[string, string, AutomationReason]> = [
    ["an empty user agent", "", "no_user_agent"],
    ["curl", "curl/8.4.0", "http_client"],
    ["python-requests", "python-requests/2.31", "http_client"],
    ["Go's HTTP client", "Go-http-client/2.0", "http_client"],
    ["node-fetch", "node-fetch/1.0 (+https://github.com/bitinn/node-fetch)", "http_client"],
    ["headless Chrome", UA.headlessChrome, "headless"],
    ["an unrecognisable custom string", "LinkChecker-Internal 3", "unparsed_ua"],
  ];
  for (const [name, userAgent, reason] of automated) {
    test(`${name} is automated (${reason})`, async () => {
      expect(await classify(userAgent)).toBe(reason);
    });
  }

  const human: Array<[string, string]> = [
    ["Instagram on iOS", UA.instagramIos],
    ["Instagram on Android", UA.instagramAndroid],
    ["Facebook on iOS", UA.facebookIos],
    ["Facebook on Android", UA.facebookAndroid],
    ["Mobile Safari", UA.mobileSafari],
    ["desktop Chrome", UA.chromeDesktop],
    ["an Android WebView", UA.androidWebView],
  ];
  for (const [name, userAgent] of human) {
    test(`${name} is a person`, async () => {
      expect(await classify(userAgent)).toBeNull();
    });
  }

  test("the parsed Chrome Headless browser counts without the raw user agent", () => {
    expect(
      classifyAutomation({ userAgent: undefined, browser: "Chrome Headless", os: "Linux" }),
    ).toBe("headless");
  });

  test("Chrome WebView and other app browsers are people", () => {
    for (const browser of ["Chrome WebView", "WebKit", "Android Browser", "GSA", "TikTok"]) {
      expect(classifyAutomation({ userAgent: "x", browser, os: "Android" })).toBeNull();
    }
  });

  test("a message from before the user agent was sent falls back to the parsed fields", () => {
    expect(
      classifyAutomation({ userAgent: undefined, browser: "Chrome", os: "Windows" }),
    ).toBeNull();
    expect(classifyAutomation({ userAgent: undefined, browser: "Unknown", os: "Unknown" })).toBe(
      "unparsed_ua",
    );
  });
});
