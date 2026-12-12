import { describe, expect, test } from "bun:test";

import { parseLinkCsv } from "@/server/api/routers/link/utils";

import { convertDataToCSV } from "./convert-links-to-csv";
import { convertDataToJSON } from "./convert-links-to-json";

type ExportRow = Parameters<typeof convertDataToCSV>[0][number];

const exported = (url: string, note: string | null = null, extra: Partial<ExportRow> = {}) =>
  ({
    type: "link",
    shortUrl: "https://ishortn.ink/my-alias",
    url,
    alias: "my-alias",
    domain: "ishortn.ink",
    name: null,
    note,
    folder: null,
    tags: [],
    disabled: false,
    blocked: false,
    archived: false,
    clicks: 0,
    createdAt: new Date("2026-11-20T10:00:00.000Z"),
    ...extra,
  }) satisfies ExportRow;

const HEADER =
  "createdAt,type,shortUrl,url,alias,domain,name,note,folder,tags,disabled,blocked,archived,clicks";

describe("convertDataToCSV", () => {
  test("writes a header row and leaves plain fields unquoted", () => {
    expect(convertDataToCSV([exported("https://a.example")])).toBe(
      `${HEADER}\r\n2026-11-20T10:00:00.000Z,link,https://ishortn.ink/my-alias,https://a.example,my-alias,ishortn.ink,,,,,false,false,false,0\r\n`,
    );
  });

  test("writes the type, folder, tags, state and clicks of every link type", () => {
    const csv = convertDataToCSV([
      exported("https://a.example", null, {
        folder: "Spring",
        tags: ["promo", "q2"],
        clicks: 1234,
      }),
      exported("https://b.example", null, { type: "qr", disabled: true }),
      exported("https://c.example", null, { type: "bio", blocked: true, archived: true }),
    ]);
    const [, ...rows] = csv.trimEnd().split("\r\n");

    expect(rows).toEqual([
      '2026-11-20T10:00:00.000Z,link,https://ishortn.ink/my-alias,https://a.example,my-alias,ishortn.ink,,,Spring,"promo, q2",false,false,false,1234',
      "2026-11-20T10:00:00.000Z,qr,https://ishortn.ink/my-alias,https://b.example,my-alias,ishortn.ink,,,,,true,false,false,0",
      "2026-11-20T10:00:00.000Z,bio,https://ishortn.ink/my-alias,https://c.example,my-alias,ishortn.ink,,,,,false,true,true,0",
    ]);
  });

  test("quotes fields with commas, quotes and line breaks", () => {
    const csv = convertDataToCSV([exported('https://a.example/?q="x",y', "one\ntwo\r\nthree")]);
    expect(csv).toContain('"https://a.example/?q=""x"",y"');
    expect(csv).toContain('"one\ntwo\r\nthree"');
  });

  test("round-trips through the CSV importer", () => {
    const links = [
      exported("https://a.example/page#section", null, { name: "Spring sale" }),
      exported('https://b.example/?tags=a,b&q="quoted"', 'note, with "quotes"\nand a newline'),
      exported("https://c.example/#/route?x=1", null),
    ];

    expect(parseLinkCsv(convertDataToCSV(links))).toEqual([
      {
        row: 2,
        url: "https://a.example/page#section",
        alias: "my-alias",
        domain: "ishortn.ink",
        note: undefined,
        name: "Spring sale",
      },
      {
        row: 3,
        url: 'https://b.example/?tags=a,b&q="quoted"',
        alias: "my-alias",
        domain: "ishortn.ink",
        note: 'note, with "quotes"\nand a newline',
        name: undefined,
      },
      {
        row: 4,
        url: "https://c.example/#/route?x=1",
        alias: "my-alias",
        domain: "ishortn.ink",
        note: undefined,
        name: undefined,
      },
    ]);
  });
});

describe("convertDataToJSON", () => {
  test("keeps every field, with tags as an array and an ISO date", () => {
    const row = exported("https://a.example", null, { type: "qr", tags: ["promo"], clicks: 7 });
    expect(JSON.parse(convertDataToJSON([row]))).toEqual([
      { ...row, createdAt: "2026-11-20T10:00:00.000Z" },
    ]);
  });
});
