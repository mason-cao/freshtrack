import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ user: vi.fn(), limit: vi.fn() }));
vi.mock("./session", () => ({ getCurrentUserId: mocks.user }));
vi.mock("./rate-limits", () => ({ checkMutationRateLimit: mocks.limit }));
import { authorizeMutation, readJsonBody } from "./api-guards";

const origin = "https://freshtrack.test";

function request(headers: Record<string, string>, body?: string) {
  return new Request(`${origin}/api/account/settings`, { method: "PATCH", headers, body });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin);
  vi.stubEnv("AUTH_URL", origin);
  mocks.user.mockResolvedValue("owner");
  mocks.limit.mockReturnValue({ ok: true });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("authorizeMutation", () => {
  it("returns the signed-in user for a same-origin request", async () => {
    expect(await authorizeMutation(request({ Origin: origin }))).toEqual({ ok: true, userId: "owner" });
    expect(mocks.limit).toHaveBeenCalledWith("owner");
  });

  it("blocks cross-origin and origin-less requests before looking up the session", async () => {
    const blocked: Record<string, string>[] = [{ Origin: "https://elsewhere.test" }, {}];
    for (const headers of blocked) {
      const access = await authorizeMutation(request(headers));
      expect(access.ok).toBe(false);
      if (!access.ok) expect(access.response.status).toBe(403);
    }
    expect(mocks.user).not.toHaveBeenCalled();
  });

  it("answers 429 with Retry-After once the user's write limit is spent", async () => {
    mocks.limit.mockReturnValue({ ok: false, retryAfterSeconds: 12 });
    const access = await authorizeMutation(request({ Origin: origin }));
    expect(access.ok).toBe(false);
    if (access.ok) return;
    expect(access.response.status).toBe(429);
    expect(access.response.headers.get("Retry-After")).toBe("12");
    expect(await access.response.json()).toEqual({ error: "Too many changes. Try again in 12 seconds." });
  });
});

describe("readJsonBody", () => {
  it("parses JSON within the size limit", async () => {
    const result = await readJsonBody(request({ "content-type": "application/json" }, '{"a":1}'), 64);
    expect(result).toEqual({ ok: true, body: { a: 1 } });
  });

  it.each([
    ["an oversized body", { "content-type": "application/json" }, JSON.stringify({ a: "x".repeat(100) }), 413],
    ["a non-JSON content type", { "content-type": "text/plain" }, "{}", 415],
    ["malformed JSON", { "content-type": "application/json" }, "{", 400],
  ])("rejects %s", async (_label, headers, body, status) => {
    const result = await readJsonBody(request(headers, body), 64);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(status);
  });
});
