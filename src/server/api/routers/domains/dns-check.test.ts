import { describe, expect, test } from "bun:test";

import { checkDomainDns, isCloudflareAddress } from "./dns-check";

import type { DnsLookup } from "./dns-check";

function dnsError(code: string) {
  return Object.assign(new Error(`query failed: ${code}`), { code });
}

// Builds a resolver from fixed answers; a missing answer is ENODATA
function lookup(answers: { a?: string[] | Error; aaaa?: string[] | Error }): DnsLookup {
  const answer = (value: string[] | Error | undefined) => async () => {
    if (value === undefined) throw dnsError("ENODATA");
    if (value instanceof Error) throw value;
    return value;
  };
  return {
    resolve4: answer(answers.a),
    resolve6: answer(answers.aaaa),
  };
}

describe("checkDomainDns", () => {
  test("a CNAME to the target (Cloudflare addresses) points at us", async () => {
    const state = await checkDomainDns(
      "qr.example.com",
      lookup({ a: ["104.21.80.1", "172.67.140.12"], aaaa: ["2606:4700:3036::ac43:8c0c"] }),
    );
    expect(state).toBe("ok");
  });

  test("a proxied or flattened record answering with Cloudflare addresses points at us", async () => {
    expect(await checkDomainDns("example.com", lookup({ a: ["172.67.140.12"] }))).toBe("ok");
    expect(
      await checkDomainDns("example.com", lookup({ aaaa: ["2606:4700:3030::6815:5001"] })),
    ).toBe("ok");
  });

  test("a CNAME to the old host (its A records) points elsewhere", async () => {
    const state = await checkDomainDns("qr.example.com", lookup({ a: ["76.76.21.21"] }));
    expect(state).toBe("elsewhere");
  });

  test("A records at the old host point elsewhere", async () => {
    const state = await checkDomainDns("example.com", lookup({ a: ["76.76.21.21"] }));
    expect(state).toBe("elsewhere");
  });

  test("a name with no records is missing", async () => {
    expect(await checkDomainDns("go.example.com", lookup({}))).toBe("missing");
    expect(
      await checkDomainDns(
        "go.example.com",
        lookup({ a: dnsError("ENOTFOUND"), aaaa: dnsError("ENOTFOUND") }),
      ),
    ).toBe("missing");
  });

  test("a failed lookup is unknown rather than a misconfiguration", async () => {
    expect(await checkDomainDns("go.example.com", lookup({ a: dnsError("ETIMEOUT") }))).toBe(
      "unknown",
    );
    // The failed AAAA lookup could have been a Cloudflare answer
    expect(
      await checkDomainDns(
        "go.example.com",
        lookup({ a: ["76.76.21.21"], aaaa: dnsError("EBADRESP") }),
      ),
    ).toBe("unknown");
  });
});

describe("isCloudflareAddress", () => {
  test("matches Cloudflare edge addresses only", () => {
    expect(isCloudflareAddress("104.16.1.1")).toBe(true);
    expect(isCloudflareAddress("2a06:98c1::1")).toBe(true);
    expect(isCloudflareAddress("76.76.21.21")).toBe(false);
    expect(isCloudflareAddress("not-an-ip")).toBe(false);
  });
});
