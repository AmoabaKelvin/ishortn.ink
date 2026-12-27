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

describe("BioRenderer owner links", () => {
  const html = renderToStaticMarkup(
    <BioRenderer
      model={{
        ...model(false),
        blocks: [
          { id: 1, type: "link", title: "Site", href: "https://link.example" },
          { id: 2, type: "whatsapp", title: "Chat", href: "https://wa.example" },
          { id: 3, type: "email", title: "Mail", href: "mailto:jane@example.com" },
          {
            id: 4,
            type: "image",
            src: "https://img.example/a.png",
            alt: "A",
            href: "https://image.example",
          },
          { id: 5, type: "social", socials: [{ platform: "x", url: "https://social.example" }] },
          { id: 6, type: "text", content: "See https://text.example" },
        ],
      }}
    />,
  );
  const anchors = [...html.matchAll(/<a [^>]*>/g)].map((m) => m[0]);
  const relOf = (href: string) => {
    const tag = anchors.find((a) => a.includes(`href="${href}`));
    return tag?.match(/rel="([^"]*)"/)?.[1];
  };

  test("marks every owner-supplied link as ugc nofollow", () => {
    for (const href of [
      "https://link.example",
      "https://wa.example",
      "https://image.example",
      "https://social.example",
    ]) {
      expect(relOf(href)).toBe("ugc nofollow noreferrer");
    }
    expect(relOf("mailto:jane@example.com")).toBe("ugc nofollow");
  });

  test("leaves text blocks unlinked and the referral credit followed", () => {
    expect(html).not.toContain('href="https://text.example');
    expect(relOf("https://ishortn.ink/solutions/creators")).toBe("noopener");
  });
});
