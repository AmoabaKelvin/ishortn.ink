import { describe, expect, test } from "bun:test";

import { TRPCError } from "@trpc/server";

import { PaddleApiError } from "@/lib/paddle/client";

import {
  checkoutAttemptFields,
  checkoutFailureProperties,
  createCheckoutWithPromoFallback,
  lemonSqueezyPromoRejected,
  paddleErrorToClient,
  paddlePreviewCharge,
  paddlePromoRejected,
  parseProviderUpdatedAt,
  pauseUpdate,
  providerErrorToClient,
  resumeUpdate,
  toInvoicePage,
} from "./utils";

import type { InvoiceListResponse } from "./utils";

describe("providerErrorToClient", () => {
  test("missing subscription maps to NOT_FOUND", () => {
    expect(providerErrorToClient(404).code).toBe("NOT_FOUND");
  });

  test("rejected changes point at the payment method", () => {
    expect(providerErrorToClient(422)).toEqual({
      code: "BAD_REQUEST",
      message: expect.stringContaining("payment method"),
    });
  });

  test("rate limits map to TOO_MANY_REQUESTS", () => {
    expect(providerErrorToClient(429).code).toBe("TOO_MANY_REQUESTS");
  });

  test.each([500, 401, null])("%p falls back to a generic message", (status) => {
    expect(providerErrorToClient(status)).toEqual({
      code: "INTERNAL_SERVER_ERROR",
      message: "Our payment provider is unavailable right now. Please try again in a few minutes.",
    });
  });
});

describe("paddleErrorToClient", () => {
  const GENERIC = {
    code: "BAD_REQUEST",
    message: "We couldn't apply this change. Please try again or contact support.",
  };

  test.each([
    [400, "subscription_one_off_discount_not_valid"],
    [400, "subscription_discount_not_valid_for_items"],
    [400, "subscription_archived_discount_application_attempt"],
    [409, "subscription_locked_renewal"],
    [422, "subscription_new_items_not_valid"],
  ])("a refused change (%p %s) gets the generic message", (status, code) => {
    expect(paddleErrorToClient(status, code)).toEqual(GENERIC);
    expect(paddleErrorToClient(status, code).message).not.toContain("payment");
  });

  test.each([
    "subscription_payment_declined",
    "subscription_payment_retry_attempts_exceeded",
    "subscription_missing_payment_method_cannot_update",
  ])("a payment failure (%s) points at the payment method", (code) => {
    expect(paddleErrorToClient(400, code)).toEqual(providerErrorToClient(422));
  });

  test.each([404, 429, 500, null])("%p maps like providerErrorToClient", (status) => {
    expect(paddleErrorToClient(status, "some_code")).toEqual(providerErrorToClient(status));
  });
});

describe("parseProviderUpdatedAt", () => {
  test("parses ISO timestamps", () => {
    expect(parseProviderUpdatedAt("2026-11-20T10:00:00.000000Z")?.toISOString()).toBe(
      "2026-11-20T10:00:00.000Z",
    );
  });

  test.each([null, undefined, "", "not a date"])("%p is null", (value) => {
    expect(parseProviderUpdatedAt(value)).toBeNull();
  });
});

describe("createCheckoutWithPromoFallback", () => {
  type Result = { error: Error | null; statusCode: number | null; url?: string };

  function recorder(results: Result[]) {
    const calls: (string | undefined)[] = [];
    const create = async (discountCode?: string) => {
      calls.push(discountCode);
      return results[calls.length - 1]!;
    };
    return { calls, create };
  }

  const ok: Result = { error: null, statusCode: 201, url: "https://checkout/1" };
  const rejected: Result = { error: new Error("code does not exist"), statusCode: 422 };

  test("without a code it calls once and never retries", async () => {
    const { calls, create } = recorder([rejected]);
    expect(await createCheckoutWithPromoFallback(create, lemonSqueezyPromoRejected)).toEqual({
      result: rejected,
      discountCode: undefined,
    });
    expect(calls).toEqual([undefined]);
  });

  test("a code that applies is sent once", async () => {
    const { calls, create } = recorder([ok]);
    const { result, discountCode } = await createCheckoutWithPromoFallback(
      create,
      lemonSqueezyPromoRejected,
      "BFCM20",
    );
    expect(result).toBe(ok);
    expect(discountCode).toBe("BFCM20");
    expect(calls).toEqual(["BFCM20"]);
  });

  test("a rejected code retries once without it and returns the retry", async () => {
    const retried: Result = { error: null, statusCode: 201, url: "https://checkout/2" };
    const { calls, create } = recorder([rejected, retried]);
    const onPromoRejected: Result[] = [];

    const { result, discountCode } = await createCheckoutWithPromoFallback(
      create,
      lemonSqueezyPromoRejected,
      "BFCM20",
      (r) => onPromoRejected.push(r),
    );

    expect(result).toBe(retried);
    expect(discountCode).toBeUndefined();
    expect(calls).toEqual(["BFCM20", undefined]);
    expect(onPromoRejected).toEqual([rejected]);
  });

  test.each([500, 429, null])("a %p failure is returned without a retry", async (statusCode) => {
    const failed: Result = { error: new Error("boom"), statusCode };
    const { calls, create } = recorder([failed]);
    const { result, discountCode } = await createCheckoutWithPromoFallback(
      create,
      lemonSqueezyPromoRejected,
      "BFCM20",
    );
    expect(result).toBe(failed);
    expect(discountCode).toBe("BFCM20");
    expect(calls).toEqual(["BFCM20"]);
  });
});

describe("paddlePromoRejected", () => {
  const paddleError = (status: number, code: string) => ({
    error: new PaddleApiError({
      method: "POST",
      path: "/transactions",
      status,
      code,
      detail: "detail",
      requestId: null,
    }),
  });

  test.each([
    [400, "transaction_discount_not_eligible"],
    [400, "discount_expired"],
    [409, "discount_usage_limit_reached"],
  ])("a %p %s is a rejected discount", (status, code) => {
    expect(paddlePromoRejected(paddleError(status, code))).toBe(true);
  });

  test.each([
    [400, "transaction_price_not_found"],
    [500, "discount_internal_error"],
    [429, "too_many_requests"],
  ])("a %p %s is not", (status, code) => {
    expect(paddlePromoRejected(paddleError(status, code))).toBe(false);
  });

  test("non-Paddle errors and successes are not", () => {
    expect(paddlePromoRejected({ error: new Error("discount") })).toBe(false);
    expect(paddlePromoRejected({ error: null })).toBe(false);
  });
});

describe("pauseUpdate", () => {
  test("voids invoices until the resume date", () => {
    expect(pauseUpdate(new Date("2026-12-23T10:00:00Z"))).toEqual({
      pause: { mode: "void", resumesAt: "2026-12-23T10:00:00.000Z" },
    });
  });
});

describe("resumeUpdate", () => {
  test("a paused subscription is unpaused", () => {
    expect(resumeUpdate("paused")).toEqual({ pause: null });
  });

  test("a cancelled subscription is uncancelled", () => {
    expect(resumeUpdate("cancelled")).toEqual({ cancelled: false });
  });
});

describe("paddlePreviewCharge", () => {
  const preview = (grandTotal: string, currencyCode = "USD") => ({
    immediate_transaction: {
      details: { totals: { grand_total: grandTotal, currency_code: currencyCode } },
    },
  });

  test("reads the prorated, discounted amount due now", () => {
    expect(paddlePreviewCharge(preview("609"))).toEqual({
      type: "amount_due",
      amount: 609,
      currencyCode: "USD",
    });
  });

  test("a change fully covered by credit is due as zero", () => {
    expect(paddlePreviewCharge(preview("0", "EUR"))).toEqual({
      type: "amount_due",
      amount: 0,
      currencyCode: "EUR",
    });
  });

  test("no immediate transaction or an unreadable total falls back to prorated", () => {
    expect(paddlePreviewCharge({ immediate_transaction: null })).toEqual({ type: "prorated" });
    expect(paddlePreviewCharge(preview("6.09"))).toEqual({ type: "prorated" });
    expect(paddlePreviewCharge(preview(""))).toEqual({ type: "prorated" });
  });
});

describe("toInvoicePage", () => {
  const invoice = (id: string, subscriptionId: number): InvoiceListResponse["data"][number] => ({
    id,
    attributes: {
      subscription_id: subscriptionId,
      status: "paid",
      status_formatted: "Paid",
      refunded: false,
      total_formatted: "$5.00",
      urls: { invoice_url: `https://app.lemonsqueezy.com/my-orders/${id}/subscription-invoice` },
      created_at: "2026-11-01T10:00:00.000000Z",
    },
  });
  const response = (
    data: InvoiceListResponse["data"],
    currentPage: number,
    lastPage: number,
  ): InvoiceListResponse => ({ data, meta: { page: { currentPage, lastPage } } });

  test("maps date, amount, status and download link", () => {
    expect(toInvoicePage(response([invoice("11", 7)], 1, 1), 7)).toEqual({
      invoices: [
        {
          id: "11",
          createdAt: "2026-11-01T10:00:00.000000Z",
          total: "$5.00",
          status: "paid",
          statusLabel: "Paid",
          refunded: false,
          invoiceUrl: "https://app.lemonsqueezy.com/my-orders/11/subscription-invoice",
        },
      ],
      nextCursor: null,
    });
  });

  test("drops invoices that belong to another subscription", () => {
    const page = toInvoicePage(response([invoice("11", 7), invoice("12", 8)], 1, 1), 7);
    expect(page.invoices.map((row) => row.id)).toEqual(["11"]);
  });

  test("points at the next page until the last one", () => {
    expect(toInvoicePage(response([], 1, 3), 7).nextCursor).toBe(2);
    expect(toInvoicePage(response([], 3, 3), 7).nextCursor).toBeNull();
  });
});

describe("checkoutFailureProperties", () => {
  test("names the arrival and the error's class", () => {
    const error = new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "unavailable" });
    expect(
      checkoutFailureProperties(
        checkoutAttemptFields.parse({
          plan: "pro",
          interval: "annual",
          source: "analytics_range",
          utm: {},
        }),
        error,
      ),
    ).toEqual({
      plan: "pro",
      interval: "annual",
      source: "analytics_range",
      error_class: "INTERNAL_SERVER_ERROR",
    });
  });

  test("adds the wrapped error's name and the default interval", () => {
    const error = new TRPCError({ code: "INTERNAL_SERVER_ERROR", cause: new TypeError("x") });
    expect(
      checkoutFailureProperties(checkoutAttemptFields.parse({ plan: "ultra" }), error),
    ).toEqual({
      plan: "ultra",
      interval: "monthly",
      error_class: "INTERNAL_SERVER_ERROR",
      error_cause: "TypeError",
    });
  });

  test("keeps the fields that fit when the input was refused", () => {
    const error = new TRPCError({ code: "BAD_REQUEST" });
    expect(
      checkoutFailureProperties(
        checkoutAttemptFields.parse({ plan: "pro", source: "x".repeat(65) }),
        error,
      ),
    ).toEqual({
      plan: "pro",
      interval: "monthly",
      error_class: "BAD_REQUEST",
    });
    expect(checkoutFailureProperties(checkoutAttemptFields.parse(null), error)).toEqual({
      error_class: "BAD_REQUEST",
    });
  });
});
