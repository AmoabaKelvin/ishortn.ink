import { describe, expect, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { BioRenderer, type BioRenderModel } from "./bio-renderer";

const model = (removeBranding: boolean): BioRenderModel => ({
  slug: "jane",
  title: "Jane",
  description: null,
  avatarUrl: null,
  theme: null,
  removeBranding,
  blocks: [{ id: 1, type: "link", title: "My site", href: "https://example.com" }],
});

describe("BioRenderer footer credit", () => {
  test("shows the bio page button linking to the creators page", () => {
    const html = renderToStaticMarkup(<BioRenderer model={model(false)} />);
    expect(html).toContain("Create your free bio page");
    expect(html).toContain(
      'href="https://ishortn.ink/solutions/creators?utm_source=bio_page&amp;utm_medium=referral&amp;utm_campaign=made_with_ishortn&amp;utm_content=jane"',
    );
    expect(html).toContain('rel="noopener"');
  });

  test("renders no credit when branding is removed", () => {
    const html = renderToStaticMarkup(<BioRenderer model={model(true)} />);
    expect(html).not.toContain("Create your free bio page");
    expect(html).not.toContain("utm_source=bio_page");
  });
});
