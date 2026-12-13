import { describe, expect, mock, test } from "bun:test";

import { LINK_UTM_PLAN_MESSAGE, PLAN_VARIANT_IDS } from "@/lib/billing/plans";
import { DEFAULT_PLATFORM_DOMAIN } from "@/lib/constants/domains";
import { link, linkCreationFailure } from "@/server/db/schema";
import { parseScrapedPage } from "@/server/lib/metadata";
import { ServerTiming } from "@/server/lib/server-timing";

import { createLink, shortenFromIntent, shortenLinkWithAutoAlias } from "./link.service";

import type { WorkspaceTRPCContext } from "../../trpc";
import type { LinkCreationFailure } from "@/server/lib/link-creation/failures";
import type { MySqlTable } from "drizzle-orm/mysql-core";

type InsertedLink = {
  url: string;
  name: string;
  alias: string;
  domain: string;
  utmParams?: unknown;
};

type FakeContextOptions = {
  failInsert?: boolean;
  plan?: "free" | "pro" | "ultra";
  /** Rows the first-link check finds: the workspace's other short links. */
  otherLinks?: { id: number }[];
  failFirstLinkCheck?: boolean;
  team?: boolean;
  /** The workspace's newest short link, which the shorten-intent landing reads first. */
  newestLink?: { id: number; alias: string; domain: string; url: string; createdAt: Date };
  /** The person's acquisition answer state; none (never asked) by default. */
  acquisitionRow?: { acquisitionAnsweredAt: Date | null; acquisitionDismissCount: number };
};

// In-memory stand-in for the queries createLink and shortenLinkWithAutoAlias make:
// the plan and default-domain lookups (no saved domain), the reserved-alias check
// for the generated alias (none reserved), the link insert, failure records, the
// monthly count update and the first-link check. `plan` sets the personal
// workspace's plan (free by default). `failInsert` and `failFirstLinkCheck` make
// that query throw like a database outage would; `team` makes it an Ultra team
// workspace.
function fakeContext({
  failInsert = false,
  plan = "free",
  otherLinks = [],
  failFirstLinkCheck = false,
  team = false,
  newestLink,
  acquisitionRow,
}: FakeContextOptions = {}) {
  const inserted: InsertedLink[] = [];
  const recordedFailures: LinkCreationFailure[] = [];
  const firstLinkChecks: number[] = [];
  const acquisitionChecks: number[] = [];
  const db = {
    query: {
      user: {
        findFirst: async () => ({
          id: "user_1",
          monthlyLinkCount: 0,
          lastLinkCountReset: new Date(),
          createdAt: new Date(),
          subscriptions:
            plan === "free"
              ? null
              : { status: "active", plan, variantId: PLAN_VARIANT_IDS[plan].monthly },
        }),
      },
      team: { findFirst: async () => ({ id: 3, defaultDomain: null }) },
      audienceFeedback: {
        findFirst: async () => {
          acquisitionChecks.push(1);
          return (
            acquisitionRow && { submittedAt: null, acquisitionDismissedAt: null, ...acquisitionRow }
          );
        },
      },
    },
    select: () => ({
      from: (table: MySqlTable) => ({
        where: () => ({
          limit: async () => {
            if (table !== link) return [];
            firstLinkChecks.push(1);
            if (failFirstLinkCheck) throw new Error("connect ECONNREFUSED");
            return otherLinks;
          },
          orderBy: () => ({ limit: async () => (newestLink ? [newestLink] : []) }),
        }),
      }),
    }),
    insert: (table: typeof link | typeof linkCreationFailure) => ({
      values: async (values: InsertedLink | LinkCreationFailure[]) => {
        if (table === linkCreationFailure && Array.isArray(values)) {
          recordedFailures.push(...values);
          return [];
        }
        if (table !== link || Array.isArray(values)) throw new Error("unexpected insert");
        if (failInsert) {
          throw Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" });
        }
        inserted.push(values);
        return [{ insertId: 7 }];
      },
    }),
    update: () => ({ set: () => ({ where: async () => {} }) }),
    // The link insert runs in a transaction; the stub hands the callback itself as `tx`.
    transaction: async <T>(run: (tx: typeof db) => Promise<T>) => run(db),
  };
  const workspace = team
    ? { type: "team", userId: "user_1", teamId: 3, teamSlug: "acme", role: "owner", plan: "ultra" }
    : {
        type: "personal",
        userId: "user_1",
        teamId: null,
        teamSlug: null,
        role: "owner",
        plan,
      };
  // SAFETY: link creation without tags, geo rules, campaign or image only reaches
  // the db methods stubbed above, plus ctx.workspace and ctx.auth.userId.
  const ctx = { db, auth: { userId: "user_1" }, workspace } as WorkspaceTRPCContext;
  return { ctx, inserted, recordedFailures, firstLinkChecks, acquisitionChecks };
}

// Safety layers that pass the URL without network or database calls.
const allowUrl = {
  preChecks: async () => ({ blocked: false, reason: "", userMessage: "" }),
  readVerdict: async () => false,
  rememberVerdict: () => {},
  scrape: async (url: string) => parseScrapedPage("<title>Page</title>", url, 200, new Headers()),
  detect: async (url: string) => ({ url, phishing: false }),
  checkAfterResponse: async () => {},
};
const noMetadata = async () => ({ title: "", description: "", image: "", favicon: "" });
const URL = "https://example.com/page";

describe("createLink", () => {
  test("creates the link when the metadata fetch throws", async () => {
    const { ctx, inserted, recordedFailures } = fakeContext();
    const result = await createLink(
      ctx,
      { url: URL },
      {
        ...allowUrl,
        fetchMetadata: async () => {
          throw new Error("metadata service unavailable");
        },
      },
    );

    expect(result).toEqual({
      id: 7,
      alias: expect.any(String),
      domain: DEFAULT_PLATFORM_DOMAIN,
      isFirstLink: true,
      askAcquisition: true,
    });
    expect(inserted).toHaveLength(1);
    expect(inserted[0]).toMatchObject({ url: URL, name: "Untitled Link" });
    expect(recordedFailures).toEqual([]);
  });

  test("returns the id, alias, domain and first-link flag of the inserted link", async () => {
    const { ctx, inserted } = fakeContext();
    const generated = await createLink(
      ctx,
      { url: URL },
      { ...allowUrl, fetchMetadata: noMetadata },
    );
    expect(generated).toEqual({
      id: 7,
      alias: inserted[0]!.alias,
      domain: DEFAULT_PLATFORM_DOMAIN,
      isFirstLink: true,
      askAcquisition: true,
    });
    expect(generated.alias).not.toBe("");

    const custom = await createLink(
      ctx,
      { url: URL, alias: "spring-sale" },
      { ...allowUrl, fetchMetadata: noMetadata },
    );
    expect(custom).toEqual({
      id: 7,
      alias: "spring-sale",
      domain: DEFAULT_PLATFORM_DOMAIN,
      isFirstLink: true,
      askAcquisition: true,
    });
    expect(inserted[1]).toMatchObject({ alias: "spring-sale", domain: DEFAULT_PLATFORM_DOMAIN });
  });

  test("uses fetched metadata when the fetch succeeds", async () => {
    const { ctx, inserted } = fakeContext();
    await createLink(
      ctx,
      { url: URL },
      {
        ...allowUrl,
        fetchMetadata: async () => ({
          title: "Example",
          description: "An example page",
          image: "",
          favicon: "",
        }),
      },
    );

    expect(inserted[0]).toMatchObject({ name: "Example" });
  });

  test("records a database failure as a server-side db failure and rethrows it", async () => {
    const { ctx, recordedFailures } = fakeContext({ failInsert: true });
    await expect(
      createLink(ctx, { url: URL }, { ...allowUrl, fetchMetadata: noMetadata }),
    ).rejects.toThrow("ECONNREFUSED");

    expect(recordedFailures).toEqual([
      {
        source: "dashboard",
        userId: "user_1",
        step: "db",
        code: "ECONNREFUSED",
        serverError: true,
        host: null,
        outcome: null,
      },
    ]);
  });

  test("records a plan rejection as a client-side validation failure", async () => {
    const { ctx, inserted, recordedFailures } = fakeContext();
    await expect(
      createLink(ctx, { url: URL, cloaking: true }, { ...allowUrl, fetchMetadata: noMetadata }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    expect(inserted).toEqual([]);
    expect(recordedFailures).toEqual([
      {
        source: "dashboard",
        userId: "user_1",
        step: "validation",
        code: "FORBIDDEN",
        serverError: false,
        host: null,
        outcome: null,
      },
    ]);
  });

  test("records a safety rejection with the account, host and outcome", async () => {
    const { ctx, inserted, recordedFailures } = fakeContext();
    const rejectUrl = {
      ...allowUrl,
      preChecks: async () => ({
        blocked: true,
        reason: "heuristics: suspicious",
        userMessage: "This URL looks suspicious",
      }),
      fetchMetadata: noMetadata,
    };
    await expect(
      createLink(ctx, { url: "https://login.example.net/verify?id=1" }, rejectUrl),
    ).rejects.toMatchObject({ code: "BAD_REQUEST", outcome: "blocked-pre-llm" });
    await expect(
      shortenLinkWithAutoAlias(ctx, { url: "https://login.example.net/verify?id=1" }, rejectUrl),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    expect(inserted).toEqual([]);
    const row = {
      source: "dashboard",
      userId: "user_1",
      step: "safety",
      code: "BAD_REQUEST",
      serverError: false,
      host: "login.example.net",
      outcome: "blocked-pre-llm",
    };
    expect(recordedFailures).toEqual([row, row]);
  });
});

describe("preview metadata", () => {
  test.each([
    ["createLink", createLink],
    ["shortenLinkWithAutoAlias", shortenLinkWithAutoAlias],
  ])("%s fetches it while the safety check runs", async (_name, create) => {
    const { ctx, inserted } = fakeContext();
    let metadataStarted!: () => void;
    const started = new Promise<void>((resolve) => (metadataStarted = resolve));
    const deps = {
      ...allowUrl,
      // Passes only once the metadata fetch has started, so this would hang if they were serial.
      preChecks: async () => {
        await started;
        return { blocked: false, reason: "", userMessage: "" };
      },
      fetchMetadata: async () => {
        metadataStarted();
        return { title: "Fetched", description: "", image: "", favicon: "" };
      },
    };

    await create(ctx, { url: URL }, deps);

    expect(inserted[0]).toMatchObject({ name: "Fetched" });
  });

  test("is dropped when the safety check rejects, and nothing is inserted", async () => {
    const { ctx, inserted } = fakeContext();
    const fetchMetadata = mock(noMetadata);
    const deps = {
      ...allowUrl,
      preChecks: async () => ({ blocked: true, reason: "sb", userMessage: "unsafe" }),
      fetchMetadata,
    };

    await expect(createLink(ctx, { url: URL }, deps)).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    await expect(shortenLinkWithAutoAlias(ctx, { url: URL }, deps)).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });

    expect(fetchMetadata).toHaveBeenCalledTimes(2);
    expect(inserted).toEqual([]);
  });

  test("is not fetched for a URL the heuristics reject", async () => {
    const { ctx } = fakeContext();
    const fetchMetadata = mock(noMetadata);

    await expect(
      createLink(ctx, { url: "http://192.168.10.20/login" }, { ...allowUrl, fetchMetadata }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    expect(fetchMetadata).not.toHaveBeenCalled();
  });

  test("reports safety, metadata and db to Server-Timing", async () => {
    const { ctx } = fakeContext();
    const timing = new ServerTiming();

    await createLink(ctx, { url: URL }, { ...allowUrl, fetchMetadata: noMetadata }, timing);

    const names = timing
      .header()
      .split(", ")
      .map((metric) => metric.split(";")[0]);
    expect(names).toEqual(expect.arrayContaining(["safety", "metadata", "db", "total"]));
  });
});

describe("first-link flag", () => {
  const deps = { ...allowUrl, fetchMetadata: noMetadata };

  test("is false when the free workspace already has another link", async () => {
    const { ctx, firstLinkChecks } = fakeContext({ otherLinks: [{ id: 3 }] });
    expect(await createLink(ctx, { url: URL }, deps)).toMatchObject({ isFirstLink: false });
    expect(await shortenLinkWithAutoAlias(ctx, { url: URL }, deps)).toMatchObject({
      isFirstLink: false,
    });
    expect(firstLinkChecks).toHaveLength(2);
  });

  test("is true for the quick-create path when no other link exists", async () => {
    const { ctx, inserted } = fakeContext();
    const result = await shortenLinkWithAutoAlias(ctx, { url: URL }, deps);
    expect(result).toEqual({
      id: 7,
      alias: inserted[0]!.alias,
      domain: DEFAULT_PLATFORM_DOMAIN,
      isFirstLink: true,
      askAcquisition: true,
    });
  });

  test("is false on a paid team workspace without running the lookup", async () => {
    const { ctx, firstLinkChecks } = fakeContext({ team: true });
    expect(await createLink(ctx, { url: URL }, deps)).toMatchObject({ isFirstLink: false });
    expect(await shortenLinkWithAutoAlias(ctx, { url: URL }, deps)).toMatchObject({
      isFirstLink: false,
    });
    expect(firstLinkChecks).toEqual([]);
  });

  test("asks the acquisition question only on a first link with no answer or dismissal", async () => {
    const { ctx, acquisitionChecks } = fakeContext({ otherLinks: [{ id: 3 }] });
    expect(await createLink(ctx, { url: URL }, deps)).toMatchObject({ askAcquisition: false });
    // Not a first link, so the answer isn't looked up.
    expect(acquisitionChecks).toEqual([]);

    const answered = fakeContext({
      acquisitionRow: { acquisitionAnsweredAt: new Date(), acquisitionDismissCount: 0 },
    });
    expect(await createLink(answered.ctx, { url: URL }, deps)).toMatchObject({
      isFirstLink: true,
      askAcquisition: false,
    });

    const dismissed = fakeContext({
      acquisitionRow: { acquisitionAnsweredAt: null, acquisitionDismissCount: 1 },
    });
    expect(await shortenLinkWithAutoAlias(dismissed.ctx, { url: URL }, deps)).toMatchObject({
      isFirstLink: true,
      askAcquisition: false,
    });
  });

  test("is false when the lookup fails, without failing link creation", async () => {
    const { ctx, inserted } = fakeContext({ failFirstLinkCheck: true });
    expect(await createLink(ctx, { url: URL }, deps)).toMatchObject({ isFirstLink: false });
    expect(inserted).toHaveLength(1);
  });
});

describe("shortenFromIntent", () => {
  const deps = { ...allowUrl, fetchMetadata: noMetadata };

  test("creates the link like quick create when the workspace has no links", async () => {
    const { ctx, inserted } = fakeContext();
    const result = await shortenFromIntent(ctx, { url: URL }, deps);
    expect(result).toEqual({
      status: "created",
      id: 7,
      alias: inserted[0]!.alias,
      domain: DEFAULT_PLATFORM_DOMAIN,
      isFirstLink: true,
      askAcquisition: true,
    });
    expect(inserted).toHaveLength(1);
  });

  test("returns the link a repeat landing already made instead of creating another", async () => {
    const newestLink = {
      id: 7,
      alias: "abc123",
      domain: DEFAULT_PLATFORM_DOMAIN,
      url: URL,
      createdAt: new Date(Date.now() - 60_000),
    };
    const { ctx, inserted } = fakeContext({ newestLink });
    expect(await shortenFromIntent(ctx, { url: URL }, deps)).toEqual({
      status: "existing",
      id: 7,
      alias: "abc123",
      domain: DEFAULT_PLATFORM_DOMAIN,
    });
    expect(inserted).toEqual([]);
  });

  test("leaves a workspace that already has links to the editor", async () => {
    const newestLink = {
      id: 3,
      alias: "older",
      domain: DEFAULT_PLATFORM_DOMAIN,
      url: "https://example.com/other",
      createdAt: new Date(),
    };
    const { ctx, inserted } = fakeContext({ newestLink });
    expect(await shortenFromIntent(ctx, { url: URL }, deps)).toEqual({ status: "editor" });
    expect(inserted).toEqual([]);
  });

  test("passes a safety rejection through with its outcome and records the host", async () => {
    const { ctx, inserted, recordedFailures } = fakeContext();
    const rejectUrl = {
      ...deps,
      preChecks: async () => ({
        blocked: true,
        reason: "heuristics: suspicious",
        userMessage: "This URL looks suspicious",
      }),
    };
    await expect(
      shortenFromIntent(ctx, { url: "https://login.example.net/verify?id=1" }, rejectUrl),
    ).rejects.toMatchObject({ code: "BAD_REQUEST", outcome: "blocked-pre-llm" });

    expect(inserted).toEqual([]);
    expect(recordedFailures).toMatchObject([
      { step: "safety", userId: "user_1", host: "login.example.net", outcome: "blocked-pre-llm" },
    ]);
  });
});

describe("createLink UTM parameters", () => {
  const utmParams = { utm_source: "newsletter", utm_medium: "email" };

  test("are refused on Free with a prompt that points to Pro", async () => {
    const { ctx, inserted } = fakeContext();
    await expect(
      createLink(ctx, { url: URL, utmParams }, { ...allowUrl, fetchMetadata: noMetadata }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", message: LINK_UTM_PLAN_MESSAGE });
    expect(inserted).toEqual([]);
  });

  test("are saved on Pro and Ultra", async () => {
    for (const plan of ["pro", "ultra"] as const) {
      const { ctx, inserted } = fakeContext({ plan });
      await createLink(ctx, { url: URL, utmParams }, { ...allowUrl, fetchMetadata: noMetadata });
      expect(inserted[0]).toMatchObject({ utmParams });
    }
  });
});
