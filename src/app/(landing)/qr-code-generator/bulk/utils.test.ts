import { describe, expect, it } from "bun:test";

import {
  BULK_QR_LIMIT_MESSAGE,
  BULK_QR_MAX_ROWS,
  bulkQrState,
  contrastWithWhite,
  getBulkQrCtaHref,
  indexCsv,
  isLowContrast,
  logoError,
  parseCsv,
  parseCsvFile,
  parseList,
  toQrContent,
} from "./utils";

describe("parseCsvFile", () => {
  it("reads the url and name columns", () => {
    const batch = parseCsvFile("url,name\nhttps://a.com/1,table-01\nhttps://a.com/2,table-02\n");
    expect(batch.codes).toEqual([
      { line: 2, name: "table-01", content: "https://a.com/1", kind: "link" },
      { line: 3, name: "table-02", content: "https://a.com/2", kind: "link" },
    ]);
    expect(batch.skipped).toEqual([]);
    expect(batch.error).toBeNull();
  });

  it("matches headers in any case", () => {
    const batch = parseCsvFile("Name,URL\nMenu,https://a.com/menu\n");
    expect(batch.codes).toEqual([
      { line: 2, name: "Menu", content: "https://a.com/menu", kind: "link" },
    ]);
  });

  it("reads a link column and names rows by line number without a name column", () => {
    const batch = parseCsvFile("id,link\n7,https://a.com/7\n8,https://a.com/8\n");
    expect(batch.codes.map((code) => [code.name, code.content])).toEqual([
      ["2", "https://a.com/7"],
      ["3", "https://a.com/8"],
    ]);
  });

  it("prefers name, then title, then alias for file names", () => {
    const batch = parseCsvFile("alias,title,url\nspring,Spring sale,https://a.com\n");
    expect(batch.codes[0]?.name).toBe("Spring-sale");
    expect(parseCsvFile("alias,url\nspring,https://a.com\n").codes[0]?.name).toBe("spring");
  });

  it("falls back to the first column without a recognised header", () => {
    const batch = parseCsvFile("Website,Notes\nhttps://a.com,first\nb.com,second\n");
    expect(batch.codes.map((code) => code.content)).toEqual(["https://a.com", "https://b.com"]);
  });

  it("reads a headerless column of links from its first row", () => {
    const batch = parseCsvFile("https://a.com\nhttps://b.com\n");
    expect(batch.codes.map((code) => [code.line, code.content])).toEqual([
      [1, "https://a.com"],
      [2, "https://b.com"],
    ]);
  });

  it("skips the name column when falling back", () => {
    const batch = parseCsvFile("name,website\nMenu,https://a.com\n");
    expect(batch.codes).toEqual([
      { line: 2, name: "Menu", content: "https://a.com", kind: "link" },
    ]);
  });

  it("keeps commas, quotes and line breaks inside quoted cells", () => {
    const batch = parseCsvFile('name,url\n"Smith, Jo","Hello, ""world""\nline two"\n');
    expect(batch.codes[0]).toMatchObject({
      name: "Smith-Jo",
      content: 'Hello, "world"\nline two',
      kind: "text",
    });
  });

  it("accepts CRLF line endings and a UTF-8 BOM", () => {
    const batch = parseCsvFile("\uFEFFURL,Name\r\nhttps://a.com,a\r\nhttps://b.com,b\r\n");
    expect(batch.codes.map((code) => [code.line, code.name, code.content])).toEqual([
      [2, "a", "https://a.com"],
      [3, "b", "https://b.com"],
    ]);
  });

  it("reads semicolon-separated exports", () => {
    const batch = parseCsvFile("url;name\nhttps://a.com;a\n");
    expect(batch.codes[0]).toMatchObject({ name: "a", content: "https://a.com" });
  });

  it("ignores blank rows and lists empty and long cells with their line numbers", () => {
    const batch = parseCsvFile(
      `url,name\n\nhttps://a.com,a\n,missing\n${"x".repeat(901)},long\n,\n${"y".repeat(900)},max\n`,
    );
    expect(batch.codes.map((code) => code.line)).toEqual([3, 7]);
    expect(batch.skipped).toEqual([
      { line: 4, reason: "Empty" },
      { line: 5, reason: "Longer than 900 characters" },
    ]);
  });

  it("rejects row 501 with the limit message", () => {
    const rows = Array.from({ length: BULK_QR_MAX_ROWS + 1 }, (_, i) => `https://a.com/${i}`);
    const batch = parseCsvFile(`url\n${rows.join("\n")}`);
    expect(batch.codes).toHaveLength(BULK_QR_MAX_ROWS);
    expect(batch.error).toBe(BULK_QR_LIMIT_MESSAGE);
    expect(BULK_QR_LIMIT_MESSAGE).toBe(
      "This tool makes up to 500 codes at a time. Split the file, or use a CSV import in your iShortn account.",
    );
    expect(parseCsvFile(`url\n${rows.slice(1).join("\n")}`).error).toBeNull();
  });

  it("de-duplicates names and strips unsafe characters", () => {
    const batch = parseCsvFile(
      "name,url\nmenu,https://a.com/1\nmenu,https://a.com/2\nMenu,https://a.com/3\na/b:c?,https://a.com/4\n",
    );
    expect(batch.codes.map((code) => code.name)).toEqual(["menu", "menu-2", "Menu-3", "a-b-c"]);
  });

  it("names a row by its line when its name has no usable characters", () => {
    expect(parseCsvFile("name,url\n???,https://a.com\n").codes[0]?.name).toBe("2");
  });
});

describe("parseList", () => {
  it("makes one code per non-blank line", () => {
    const batch = parseList("https://a.com\n\n  \nexample.com/menu\r\nHello\n");
    expect(batch.codes).toEqual([
      { line: 1, name: "1", content: "https://a.com", kind: "link" },
      { line: 4, name: "4", content: "https://example.com/menu", kind: "link" },
      { line: 5, name: "5", content: "Hello", kind: "text" },
    ]);
    expect(batch.skipped).toEqual([]);
  });

  it("skips lines over 900 characters", () => {
    const batch = parseList(`https://a.com\n${"a".repeat(901)}`);
    expect(batch.codes).toHaveLength(1);
    expect(batch.skipped).toEqual([{ line: 2, reason: "Longer than 900 characters" }]);
  });

  it("is empty for empty input", () => {
    expect(parseList("")).toEqual({ codes: [], skipped: [], error: null });
  });
});

describe("toQrContent", () => {
  it("keeps http and https links unchanged", () => {
    expect(toQrContent("https://example.com/a b")).toEqual({
      content: "https://example.com/a b",
      kind: "link",
    });
    expect(toQrContent("HTTP://example.com")).toEqual({
      content: "HTTP://example.com",
      kind: "link",
    });
  });

  it("adds https to text that looks like a domain", () => {
    expect(toQrContent("example.com/menu")).toEqual({
      content: "https://example.com/menu",
      kind: "link",
    });
  });

  it("leaves other text alone", () => {
    for (const text of ["Hello", "jo@example.com", "1.5", "Table 4", "mailto:jo@example.com"]) {
      expect(toQrContent(text)).toEqual({ content: text, kind: "text" });
    }
  });
});

describe("parseCsv", () => {
  it("parses RFC 4180 records", () => {
    expect(parseCsv('a,"b,c"\r\n"d""e",\n')).toEqual([
      ["a", "b,c"],
      ['d"e', ""],
    ]);
    expect(parseCsv("a,b")).toEqual([["a", "b"]]);
  });
});

describe("indexCsv", () => {
  it("lists every file next to its content", () => {
    const csv = indexCsv([
      { line: 2, name: "menu", content: "https://a.com/menu", kind: "link" },
      { line: 3, name: "note", content: 'Say "hi", then', kind: "text" },
    ]);
    expect(csv).toBe(
      '\uFEFFfile,content\r\nmenu.png,https://a.com/menu\r\nmenu.svg,https://a.com/menu\r\nnote.png,"Say ""hi"", then"\r\nnote.svg,"Say ""hi"", then"\r\n',
    );
  });
});

describe("contrast", () => {
  it("measures contrast against white", () => {
    expect(contrastWithWhite("#000000")).toBeCloseTo(21, 5);
    expect(contrastWithWhite("#ffffff")).toBeCloseTo(1, 5);
    expect(contrastWithWhite("nope")).toBeNull();
  });

  it("flags colours under 3:1", () => {
    expect(isLowContrast("#000000")).toBe(false);
    expect(isLowContrast("#1e3a8a")).toBe(false);
    expect(isLowContrast("#facc15")).toBe(true);
    expect(isLowContrast("#959595")).toBe(true);
  });
});

describe("logoError", () => {
  it("accepts PNG and JPEG up to 2 MB", () => {
    expect(logoError({ type: "image/png", size: 2 * 1024 * 1024 })).toBeNull();
    expect(logoError({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(logoError({ type: "image/png", size: 2 * 1024 * 1024 + 1 })).not.toBeNull();
    expect(logoError({ type: "image/svg+xml", size: 1000 })).not.toBeNull();
  });
});

describe("bulkQrState", () => {
  it("draws plain modules with the dashboard's logo settings", () => {
    const state = bulkQrState("https://a.com", "#1e3a8a", "data:image/png;base64,AAAA");
    expect(state).toMatchObject({
      text: "https://a.com",
      darkColor: "#1e3a8a",
      lightColor: "#ffffff",
      pixelStyle: "square",
      logoImage: "data:image/png;base64,AAAA",
      logoSize: 25,
      logoMargin: 4,
      seed: 0,
    });
  });
});

describe("getBulkQrCtaHref", () => {
  it("sends signed-out visitors to sign-up with the tool's UTM tags", () => {
    expect(getBulkQrCtaHref(null)).toBe(
      "/auth/sign-up?utm_source=ishortn_site&utm_medium=landing&utm_campaign=bulk-qr-generator&utm_content=cta",
    );
    expect(getBulkQrCtaHref(true)).toBe("/dashboard");
  });
});
