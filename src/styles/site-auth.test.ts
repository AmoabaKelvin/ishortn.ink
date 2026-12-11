import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";

const css = await Bun.file(new URL("./site-auth.css", import.meta.url)).text();

// Mirrors the sign-up page: Clerk's root box (card class taken from production markup) followed
// by the server-rendered hint line.
function hintDisplay(cardClass: string | null, hintAttr: "verify" | "") {
  const card = cardClass
    ? `<div class="cl-rootBox"><div class="cl-cardBox ${cardClass} cl-internal-abc123"></div></div>`
    : "";
  document.body.innerHTML = `<div data-theme="site"><div>${card}<p data-email-link-hint="${hintAttr}">Clicked the link in your email?</p></div></div>`;
  const hint = document.querySelector("[data-email-link-hint]");
  if (!hint) throw new Error("hint not rendered");
  return getComputedStyle(hint).display;
}

beforeAll(() => {
  GlobalRegistrator.register();
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);
});

afterAll(async () => {
  await GlobalRegistrator.unregister();
});

describe("sign-up email link hint", () => {
  test("shows on Clerk's email link verify card", () => {
    expect(hintDisplay("cl-signUp-emailLinkVerify", "")).toBe("block");
    expect(hintDisplay("cl-signUp-emailLinkVerify", "verify")).toBe("block");
  });

  test("shows on a server-rendered verify step before Clerk mounts", () => {
    expect(hintDisplay(null, "verify")).toBe("block");
  });

  test("hides on the start, email code and SSO callback cards", () => {
    for (const cardClass of ["cl-signUp-start", "cl-signUp-emailCode", "cl-signUp-ssoCallback"]) {
      expect(hintDisplay(cardClass, "")).toBe("none");
      expect(hintDisplay(cardClass, "verify")).toBe("none");
    }
  });

  test("hides before Clerk mounts on other steps", () => {
    expect(hintDisplay(null, "")).toBe("none");
  });
});
