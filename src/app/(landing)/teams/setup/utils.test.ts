import { describe, expect, it } from "bun:test";

import wrangler from "../../../../../wrangler.jsonc";
import { TEAM_SETUP_EMAIL, TEAM_SETUP_MAILTO } from "./utils";

describe("team setup contact", () => {
  it("emails the EMAIL_REPLY_TO inbox from wrangler.jsonc", () => {
    expect(TEAM_SETUP_EMAIL).toBe(wrangler.vars.EMAIL_REPLY_TO);
  });

  it("encodes the subject and questions", () => {
    const url = new URL(TEAM_SETUP_MAILTO);
    expect(url.pathname).toBe(TEAM_SETUP_EMAIL);
    expect(url.searchParams.get("subject")).toBe("Team setup");
    expect(url.searchParams.get("body")?.split("\n")).toEqual([
      "Organisation:",
      "Website:",
      "What you use now (Bitly, Linktree, a spreadsheet, nothing yet):",
      "Roughly how many links and QR codes:",
      "Your domain for short links, if you have one:",
      "How many people need access:",
      "Anything printed that must keep working:",
    ]);
    expect(TEAM_SETUP_MAILTO).not.toMatch(/[\s+]/);
  });
});
