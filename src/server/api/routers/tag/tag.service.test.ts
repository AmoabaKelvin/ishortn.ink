import { afterAll, beforeEach, describe, expect, test } from "bun:test";

import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import * as schema from "@/server/db/schema";

import { associateTagsWithLink, deleteTag, getUserTags } from "./tag.service";

import type { WorkspaceTRPCContext } from "../../trpc";

// Exercises tag deletion against a real MySQL. Set TEST_DATABASE_URL to run
// them; see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("deleteTag (MySQL)", () => {
  const pool = mysql.createPool({ uri: testDatabaseUrl ?? "", connectionLimit: 5 });
  const db = drizzle(pool, { schema, mode: "default" });

  const OWNER = "tag_delete_test_owner";
  const OTHER = "tag_delete_test_other";
  const USERS = [OWNER, OTHER];
  const HOOK_TIMEOUT_MS = 30_000;

  // SAFETY: mirrors what workspaceProcedure resolves for a personal free workspace;
  // the code under test reads only db, auth.userId and workspace.
  const personalCtx = (userId: string) =>
    ({
      db,
      auth: { userId },
      restrictedAt: null,
      workspace: {
        type: "personal",
        userId,
        teamId: null,
        teamSlug: null,
        role: "owner",
        plan: "free",
      },
    }) as WorkspaceTRPCContext;

  const ownerCtx = personalCtx(OWNER);
  const otherCtx = personalCtx(OTHER);

  let firstLinkId = 0;
  let secondLinkId = 0;

  async function cleanup() {
    const links = await db.query.link.findMany({ where: inArray(schema.link.userId, USERS) });
    if (links.length) {
      await db.delete(schema.linkTag).where(
        inArray(
          schema.linkTag.linkId,
          links.map((row) => row.id),
        ),
      );
    }
    await db.delete(schema.tag).where(inArray(schema.tag.userId, USERS));
    await db.delete(schema.link).where(inArray(schema.link.userId, USERS));
    await db.delete(schema.user).where(inArray(schema.user.id, USERS));
  }

  async function insertLink(alias: string) {
    const [inserted] = await db.insert(schema.link).values({
      url: "https://example.org",
      alias,
      domain: "ishortn.ink",
      userId: OWNER,
    });
    return Number(inserted.insertId);
  }

  async function linkTagNames(linkId: number) {
    const rows = await db
      .select({ name: schema.tag.name })
      .from(schema.linkTag)
      .innerJoin(schema.tag, eq(schema.linkTag.tagId, schema.tag.id))
      .where(eq(schema.linkTag.linkId, linkId));
    return rows.map((row) => row.name).sort();
  }

  async function ownerTag(name: string) {
    const row = await db.query.tag.findFirst({
      where: (table, { and, eq }) => and(eq(table.userId, OWNER), eq(table.name, name)),
    });
    if (!row) throw new Error(`missing tag ${name}`);
    return row;
  }

  beforeEach(async () => {
    await cleanup();
    await db.insert(schema.user).values([
      { id: OWNER, name: "Owner", email: "tag-owner@acme.test" },
      { id: OTHER, name: "Other", email: "tag-other@acme.test" },
    ]);
    firstLinkId = await insertLink("tag-delete-test-1");
    secondLinkId = await insertLink("tag-delete-test-2");
    await associateTagsWithLink(ownerCtx, firstLinkId, ["marketing", "sales"]);
    await associateTagsWithLink(ownerCtx, secondLinkId, ["marketing"]);
  }, HOOK_TIMEOUT_MS);

  afterAll(async () => {
    await cleanup();
    await pool.end();
  });

  test("list counts the links carrying each tag", async () => {
    await associateTagsWithLink(ownerCtx, secondLinkId, ["marketing", "unused"]);
    await associateTagsWithLink(ownerCtx, secondLinkId, ["marketing"]);

    const tags = await getUserTags(ownerCtx);
    expect(tags.map(({ name, linkCount }) => ({ name, linkCount }))).toEqual([
      { name: "marketing", linkCount: 2 },
      { name: "sales", linkCount: 1 },
      { name: "unused", linkCount: 0 },
    ]);
    expect(await getUserTags(otherCtx)).toEqual([]);
  });

  test("deleting a tag removes it and its link rows but keeps the links", async () => {
    const marketing = await ownerTag("marketing");

    await deleteTag(ownerCtx, marketing.id);

    expect(
      await db.query.tag.findFirst({ where: eq(schema.tag.id, marketing.id) }),
    ).toBeUndefined();
    expect(
      await db.query.linkTag.findMany({ where: eq(schema.linkTag.tagId, marketing.id) }),
    ).toEqual([]);
    expect(await linkTagNames(firstLinkId)).toEqual(["sales"]);
    expect(await linkTagNames(secondLinkId)).toEqual([]);
    const links = await db.query.link.findMany({ where: eq(schema.link.userId, OWNER) });
    expect(links).toHaveLength(2);
  });

  test("deleting a tag with no links works", async () => {
    await associateTagsWithLink(ownerCtx, secondLinkId, ["marketing", "unused"]);
    await associateTagsWithLink(ownerCtx, secondLinkId, ["marketing"]);
    const unused = await ownerTag("unused");

    await deleteTag(ownerCtx, unused.id);

    expect((await getUserTags(ownerCtx)).map((row) => row.name)).toEqual(["marketing", "sales"]);
  });

  test("another workspace's tag is not found and nothing changes", async () => {
    const marketing = await ownerTag("marketing");

    await expect(deleteTag(otherCtx, marketing.id)).rejects.toMatchObject({ code: "NOT_FOUND" });

    expect(await db.query.tag.findFirst({ where: eq(schema.tag.id, marketing.id) })).toBeDefined();
    expect(await linkTagNames(firstLinkId)).toEqual(["marketing", "sales"]);
    expect(await linkTagNames(secondLinkId)).toEqual(["marketing"]);
  });
});
