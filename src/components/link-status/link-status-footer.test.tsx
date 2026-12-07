import { describe, expect, it } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { LinkStatusFooter } from "./link-status-footer";
import { REPORT_ABUSE_URL, getBlockedLinkStatus } from "./utils";

describe("LinkStatusFooter", () => {
  it("shows only Report abuse on unsafe-link pages", () => {
    const { campaign } = getBlockedLinkStatus("phishing-rescan: phishing-database-domains");
    const html = renderToStaticMarkup(<LinkStatusFooter campaign={campaign} branded />);

    expect(html).toContain(`href="${REPORT_ABUSE_URL}"`);
    expect(html).not.toContain("Create your own free short link");
    expect(html).not.toContain("sign-up");
  });

  it("links inactive and expired pages to the homepage, not the sign-up page", () => {
    for (const campaign of [getBlockedLinkStatus(null).campaign, "expired", "not_found"] as const) {
      const html = renderToStaticMarkup(<LinkStatusFooter campaign={campaign} branded />);

      expect(html).toContain(
        `href="https://ishortn.ink/?utm_source=short_link&amp;utm_medium=referral&amp;utm_campaign=${campaign}"`,
      );
      expect(html).toContain("Create your own free short link");
      expect(html).not.toContain("sign-up");
      expect(html).toContain(`href="${REPORT_ABUSE_URL}"`);
    }
  });

  it("keeps custom domains free of iShortn links", () => {
    const html = renderToStaticMarkup(<LinkStatusFooter campaign="expired" branded={false} />);

    expect(html).not.toContain("ishortn.ink");
  });
});
