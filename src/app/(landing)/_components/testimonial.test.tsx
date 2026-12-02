import { describe, expect, it } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { testimonials } from "@/lib/copy/testimonials";

import { Testimonial } from "./testimonial";

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");

describe("Testimonial", () => {
  it("renders each quote verbatim with its attribution", () => {
    const html = renderToStaticMarkup(<Testimonial />);
    for (const t of testimonials) {
      expect(text(html)).toContain(t.quote);
      expect(text(html)).toContain(t.name);
      expect(text(html)).toContain(t.company);
    }
    expect(html.match(/<figure/g)).toHaveLength(testimonials.length);
    expect(html).toContain("<blockquote");
    expect(html).toContain("<figcaption");
  });

  it("renders several entries side by side", () => {
    const second = { id: "second", quote: "Second quote.", name: "Sam Lee", company: "Acme" };
    const html = renderToStaticMarkup(<Testimonial testimonials={[...testimonials, second]} />);
    expect(html.match(/<figure/g)).toHaveLength(testimonials.length + 1);
    expect(html).toContain("md:grid-cols-2");
  });

  it("spans the last card across the row when the count is odd", () => {
    const entry = (id: string) => ({ id, quote: "Quote.", name: "Sam Lee", company: "Acme" });
    const odd = renderToStaticMarkup(<Testimonial testimonials={["a", "b", "c"].map(entry)} />);
    expect(odd.match(/md:col-span-2/g)).toHaveLength(1);
    expect(odd.lastIndexOf("<figure")).toBeLessThan(odd.indexOf("md:col-span-2"));
    const even = renderToStaticMarkup(<Testimonial testimonials={["a", "b"].map(entry)} />);
    expect(even).not.toContain("md:col-span-2");
  });

  it("shows the role before the company and the logo when given", () => {
    const entry = {
      id: "with-logo",
      quote: "Quote.",
      name: "Chris Lastra",
      role: "Marketing Manager",
      company: "AIRO",
      logo: "/images/customers/airo.svg",
    };
    const html = renderToStaticMarkup(<Testimonial testimonials={[entry]} />);
    expect(text(html)).toContain("Marketing Manager, AIRO");
    expect(html).toMatch(/<img[^>]*src="\/images\/customers\/airo.svg"/);
    expect(html).toMatch(/<img[^>]*alt="AIRO"/);
  });

  it("draws square logo marks taller than wordmarks", () => {
    const entry = { id: "m", quote: "Quote.", name: "Sam Lee", company: "Acme", logo: "/m.png" };
    const mark = renderToStaticMarkup(
      <Testimonial testimonials={[{ ...entry, logoMark: true }]} />,
    );
    expect(mark).toMatch(/<img[^>]*class="[^"]*h-12/);
    expect(renderToStaticMarkup(<Testimonial testimonials={[entry]} />)).toMatch(
      /<img[^>]*class="[^"]*h-7/,
    );
  });

  it("links to the customer story when given", () => {
    const entry = {
      id: "with-story",
      quote: "Quote.",
      name: "Chris Lastra",
      company: "AIRO",
      href: "/customers/airo",
    };
    const html = renderToStaticMarkup(<Testimonial testimonials={[entry]} />);
    expect(html).toMatch(/<a[^>]*href="\/customers\/airo"/);
    expect(text(html)).toContain("Read the story");
  });

  it("links the AIRO quote to its story", () => {
    expect(testimonials.find((t) => t.id === "chris-lastra-airo")?.href).toBe("/customers/airo");
  });

  it("links the ACEC New York quote to its story", () => {
    expect(testimonials.find((t) => t.id === "jen-waterbury-acec-ny")?.href).toBe(
      "/customers/acec-new-york",
    );
  });

  it("links the Critchfield Communications quote to its story", () => {
    expect(
      testimonials.find((t) => t.id === "jade-critchfield-critchfield-communications")?.href,
    ).toBe("/customers/critchfield-communications");
  });

  it("shows only the company and no image without a role or logo", () => {
    const entry = { id: "plain", quote: "Quote.", name: "Sam Lee", company: "Acme" };
    const html = renderToStaticMarkup(<Testimonial testimonials={[entry]} />);
    expect(text(html)).toContain("Acme");
    expect(text(html)).not.toContain(", Acme");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<a ");
  });

  it("renders nothing without entries", () => {
    expect(renderToStaticMarkup(<Testimonial testimonials={[]} />)).toBe("");
  });
});
