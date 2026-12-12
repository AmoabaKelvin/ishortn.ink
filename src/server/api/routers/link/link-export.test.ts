import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { subDays } from "date-fns";
import { inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import { convertDataToCSV } from "@/lib/utils/convert-links-to-csv";
import { convertDataToJSON } from "@/lib/utils/convert-links-to-json";
import * as schema from "@/server/db/schema";

import { exportAllUserLinks } from "./link.service";

import type { WorkspaceTRPCContext } from "../../trpc";

// Exercises the link export against a real MySQL. Set TEST_DATABASE_URL to
// run it; see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("exportAllUserLinks (MySQL)", () => {
  const pool = mysql.createPool({ uri: testDatabaseUrl ?? "", connectionLimit: 5 });
  const db = drizzle(pool, { schema, mode: "default" });

  const OWNER = "link_export_owner";
  const OTHER = "link_export_other";
  const DOMAIN = "ishortn.ink";
  const HOOK_TIMEOUT_MS = 30_000;

  // SAFETY: mirrors what workspaceProcedure resolves for a personal workspace;
  // exportAllUserLinks reads only db and workspace.
  const ctx = {
    db,
    auth: { userId: OWNER },
    restrictedAt: null,
    workspace: {
      type: "personal",
      userId: OWNER,
      teamId: null,
      teamSlug: null,
      role: "owner",
      plan: "free",
    },
  } as WorkspaceTRPCContext;

  async function cleanup() {
    const users = [OWNER, OTHER];
    const ids = (
      await db
        .select({ id: schema.link.id })
        .from(schema.link)
        .where(inArray(schema.link.userId, users))
    ).map((row) => row.id);
    if (ids.length) {
      await db.delete(schema.linkVisit).where(inArray(schema.linkVisit.linkId, ids));
      await db
        .delete(schema.linkVisitDailySummary)
        .where(inArray(schema.linkVisitDailySummary.linkId, ids));
      await db.delete(schema.linkTag).where(inArray(schema.linkTag.linkId, ids));
    }
    await db.delete(schema.link).where(inArray(schema.link.userId, users));
    await db.delete(schema.tag).where(inArray(schema.tag.userId, users));
    await db.delete(schema.folder).where(inArray(schema.folder.userId, users));
    await db.delete(schema.user).where(inArray(schema.user.id, users));
  }

  async function insertLink(values: Omit<typeof schema.link.$inferInsert, "domain">) {
    const [inserted] = await db.insert(schema.link).values({ domain: DOMAIN, ...values });
    return Number(inserted.insertId);
  }

  beforeAll(async () => {
    await cleanup();
    await db.insert(schema.user).values([{ id: OWNER }, { id: OTHER }]);
    const [folderRow] = await db.insert(schema.folder).values({ name: "Spring", userId: OWNER });
    const [tagA] = await db.insert(schema.tag).values({ name: "promo", userId: OWNER });
    const [tagB] = await db.insert(schema.tag).values({ name: "flyer", userId: OWNER });

    const created = new Date("2026-11-01T10:00:00.000Z");
    const plain = await insertLink({
      url: "https://example.com/plain",
      alias: "link-export-plain",
      userId: OWNER,
      name: "Plain",
      folderId: Number(folderRow.insertId),
      createdAt: created,
    });
    const qr = await insertLink({
      url: "https://example.com/qr",
      alias: "link-export-qr",
      userId: OWNER,
      isQrCode: true,
      disabled: true,
      createdAt: new Date(created.getTime() + 1000),
    });
    const bio = await insertLink({
      url: "https://example.com/bio",
      alias: "link-export-bio",
      userId: OWNER,
      isBioLink: true,
      blocked: true,
      createdAt: new Date(created.getTime() + 2000),
    });
    const other = await insertLink({
      url: "https://example.com/other",
      alias: "link-export-other",
      userId: OTHER,
    });

    await db.insert(schema.linkTag).values([
      { linkId: plain, tagId: Number(tagA.insertId) },
      { linkId: plain, tagId: Number(tagB.insertId) },
    ]);
    const now = new Date();
    await db.insert(schema.linkVisit).values([
      { linkId: plain, createdAt: now },
      { linkId: plain, createdAt: subDays(now, 2) },
      { linkId: qr, createdAt: now },
      { linkId: other, createdAt: now },
    ]);
    // Clicks older than the retention window, kept only as daily rollups.
    await db.insert(schema.linkVisitDailySummary).values([
      { linkId: plain, date: "2025-01-01", clicks: 1000 },
      { linkId: plain, date: "2025-01-02", clicks: 500 },
      { linkId: bio, date: "2025-01-01", clicks: 3 },
    ]);
  }, HOOK_TIMEOUT_MS);

  afterAll(async () => {
    await cleanup();
    await pool.end();
  }, HOOK_TIMEOUT_MS);

  test("exports normal, QR and bio links with folder, tags, state and click totals", async () => {
    const rows = await exportAllUserLinks(ctx);

    expect(rows.map(({ createdAt: _createdAt, ...row }) => row)).toEqual([
      {
        type: "link",
        shortUrl: `https://${DOMAIN}/link-export-plain`,
        url: "https://example.com/plain",
        alias: "link-export-plain",
        domain: DOMAIN,
        name: "Plain",
        note: null,
        folder: "Spring",
        tags: ["flyer", "promo"],
        disabled: false,
        blocked: false,
        archived: false,
        clicks: 1502,
      },
      {
        type: "qr",
        shortUrl: `https://${DOMAIN}/link-export-qr`,
        url: "https://example.com/qr",
        alias: "link-export-qr",
        domain: DOMAIN,
        name: null,
        note: null,
        folder: null,
        tags: [],
        disabled: true,
        blocked: false,
        archived: false,
        clicks: 1,
      },
      {
        type: "bio",
        shortUrl: `https://${DOMAIN}/link-export-bio`,
        url: "https://example.com/bio",
        alias: "link-export-bio",
        domain: DOMAIN,
        name: null,
        note: null,
        folder: null,
        tags: [],
        disabled: false,
        blocked: true,
        archived: false,
        clicks: 3,
      },
    ]);
  });

  test("CSV and JSON files carry every link type and column", async () => {
    const rows = await exportAllUserLinks(ctx);

    const [header, ...lines] = convertDataToCSV(rows).trimEnd().split("\r\n");
    expect(header).toBe(
      "createdAt,type,shortUrl,url,alias,domain,name,note,folder,tags,disabled,blocked,archived,clicks",
    );
    expect(lines).toEqual([
      `2026-11-01T10:00:00.000Z,link,https://${DOMAIN}/link-export-plain,https://example.com/plain,link-export-plain,${DOMAIN},Plain,,Spring,"flyer, promo",false,false,false,1502`,
      `2026-11-01T10:00:01.000Z,qr,https://${DOMAIN}/link-export-qr,https://example.com/qr,link-export-qr,${DOMAIN},,,,,true,false,false,1`,
      `2026-11-01T10:00:02.000Z,bio,https://${DOMAIN}/link-export-bio,https://example.com/bio,link-export-bio,${DOMAIN},,,,,false,true,false,3`,
    ]);

    const json = JSON.parse(convertDataToJSON(rows));
    expect(json.map((row: { type: string }) => row.type)).toEqual(["link", "qr", "bio"]);
    expect(json[0]).toMatchObject({
      shortUrl: `https://${DOMAIN}/link-export-plain`,
      folder: "Spring",
      tags: ["flyer", "promo"],
      clicks: 1502,
      createdAt: "2026-11-01T10:00:00.000Z",
    });
  });
});
