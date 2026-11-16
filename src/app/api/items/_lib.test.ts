import { checkMutationRateLimit } from "@/lib/rate-limits";
import { validateCreateItemPayload, validatePatchItemPayload } from "@/lib/item-validation";
import { describe, expect, it } from "vitest";
import { readItemBody } from "./_lib";

function itemRequest(headers: Record<string, string>, body = "{}") {
  return new Request("https://freshtrack.test/api/items", { method: "POST", headers, body });
}

describe("item API security limits", () => {
  it("rejects create payloads with oversized text fields", () => {
    const basePayload = {
      name: "Greek yogurt",
      expirationDate: "2026-05-20",
      quantity: 1,
      unit: "container",
    };

    expect(
      validateCreateItemPayload({
        ...basePayload,
        name: "x".repeat(81),
      })
    ).toEqual({ ok: false, error: "Item name must be 80 characters or fewer." });

    expect(
      validateCreateItemPayload({
        ...basePayload,
        unit: "x".repeat(25),
      })
    ).toEqual({ ok: false, error: "Unit must be 24 characters or fewer." });

    expect(
      validateCreateItemPayload({
        ...basePayload,
        notes: "x".repeat(501),
      })
    ).toEqual({ ok: false, error: "Notes must be 500 characters or fewer." });
  });

  it("rejects patch payloads with oversized text fields", () => {
    expect(validatePatchItemPayload({ name: "x".repeat(81) })).toEqual({
      ok: false,
      error: "Item name must be 80 characters or fewer.",
    });

    expect(validatePatchItemPayload({ unit: "x".repeat(25) })).toEqual({
      ok: false,
      error: "Unit must be 24 characters or fewer.",
    });

    expect(validatePatchItemPayload({ notes: "x".repeat(501) })).toEqual({
      ok: false,
      error: "Notes must be 500 characters or fewer.",
    });
  });

  it("rejects direct status changes through generic item patches", () => {
    expect(validatePatchItemPayload({ status: "wasted" })).toEqual({
      ok: false,
      error: "Use the consume, waste, or restore endpoints to change item status.",
    });
  });

  it("rejects numeric values that would poison aggregates", () => {
    const basePayload = {
      name: "Greek yogurt",
      expirationDate: "2026-05-20",
    };

    expect(
      validateCreateItemPayload({ ...basePayload, quantity: 1_000_001 })
    ).toEqual({
      ok: false,
      error: "Quantity must be greater than zero and no more than 1,000,000.",
    });
    expect(validatePatchItemPayload({ costEstimate: 1_000_001 })).toEqual({
      ok: false,
      error: "Cost estimate must be between zero and 1,000,000.",
    });
  });

  it("rejects oversized JSON requests by content-length before reading them", async () => {
    const result = await readItemBody(
      itemRequest({ "content-type": "application/json", "content-length": "8193" })
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(413);
  });

  it("rejects oversized JSON requests when content-length is missing", async () => {
    const result = await readItemBody(
      itemRequest({ "content-type": "application/json" }, JSON.stringify({ notes: "x".repeat(9000) }))
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.response.status).toBe(413);
    expect(await result.response.json()).toEqual({ error: "Request body is too large." });
  });

  it("parses valid JSON requests within the body size limit", async () => {
    const result = await readItemBody(
      itemRequest({ "content-type": "application/json" }, JSON.stringify({ name: "Greek yogurt" }))
    );
    expect(result).toEqual({ ok: true, body: { name: "Greek yogurt" } });
  });

  it("rejects JSON bodies without a JSON content type", async () => {
    const result = await readItemBody(itemRequest({ "content-type": "text/plain" }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.response.status).toBe(415);
    expect(await result.response.json()).toEqual({ error: "Content-Type must be application/json." });
  });

  it("limits item mutations per user within a fixed window", () => {
    const userId = "rate-limited-user";
    const now = Date.UTC(2026, 4, 13, 12, 0, 0);

    for (let i = 0; i < 60; i++) {
      expect(checkMutationRateLimit(userId, now + i).ok).toBe(true);
    }

    expect(checkMutationRateLimit(userId, now + 60)).toEqual({
      ok: false,
      retryAfterSeconds: 60,
    });

    expect(checkMutationRateLimit(userId, now + 60_001).ok).toBe(true);
  });
});
