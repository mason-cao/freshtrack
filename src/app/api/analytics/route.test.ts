import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const TEST_ORIGIN = "https://freshtrack.up.railway.app";

const dbMock = vi.hoisted(() => ({
  insert: vi.fn(),
}));

const authMock = vi.hoisted(() => vi.fn());

vi.mock("@/db", () => ({
  db: dbMock,
}));

vi.mock("@/auth", () => ({
  auth: authMock,
}));

import { POST } from "./route";
import { ANALYTICS_EVENT_RATE_LIMIT, ANALYTICS_TOTAL_RATE_LIMIT } from "@/lib/rate-limits";

// The limiters keep their buckets on globalThis; empty them so tests stay independent.
function resetRateLimits() {
  const stores = (globalThis as { freshtrackRateLimits?: Map<string, Map<string, number[]>> })
    .freshtrackRateLimits;
  for (const buckets of stores?.values() ?? []) buckets.clear();
}

async function postRepeatedly(
  count: number,
  request: (i: number) => { visitorId: string; headers: Record<string, string> }
) {
  let response: Response | null = null;
  for (let i = 0; i < count; i++) {
    const { visitorId, headers } = request(i);
    response = await POST(analyticsRequest({ eventName: "page_view", visitorId, path: "/" }, headers));
  }
  return response;
}

function analyticsRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request(`${TEST_ORIGIN}/api/analytics`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: TEST_ORIGIN,
      "user-agent": "Vitest",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/analytics", () => {
  beforeEach(() => {
    dbMock.insert.mockReset();
    authMock.mockReset();
    resetRateLimits();
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", TEST_ORIGIN);
    vi.stubEnv("AUTH_URL", TEST_ORIGIN);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("stores a valid same-origin analytics event with the current user id", async () => {
    const insertValues = vi.fn(async () => undefined);
    dbMock.insert.mockReturnValue({ values: insertValues });
    authMock.mockResolvedValue({ user: { id: "user_123" } });

    const response = await POST(
      analyticsRequest({
        eventName: "page_view",
        visitorId: "route-test-visitor",
        path: "/?utm_source=reddit",
        referrer: "https://www.reddit.com/r/SideProject/?share=secret",
        utmSource: "reddit",
        utmMedium: "community",
        utmCampaign: "launch",
        utmContent: "sideproject",
      })
    );

    expect(response.status).toBe(204);
    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "page_view",
        visitorId: "route-test-visitor",
        path: "/",
        referrer: "https://www.reddit.com/r/SideProject/",
        utmSource: "reddit",
        utmMedium: "community",
        utmCampaign: "launch",
        utmContent: "sideproject",
        userId: "user_123",
        userAgent: "Vitest",
      })
    );
  });

  it("rejects cross-origin analytics posts before writing", async () => {
    const insertValues = vi.fn(async () => undefined);
    dbMock.insert.mockReturnValue({ values: insertValues });

    const response = await POST(
      analyticsRequest(
        {
          eventName: "page_view",
          visitorId: "cross-origin-visitor",
          path: "/",
        },
        { origin: "https://evil.test" }
      )
    );

    expect(response.status).toBe(403);
    expect(insertValues).not.toHaveBeenCalled();
  });

  it("rejects public analytics posts without browser origin headers", async () => {
    const insertValues = vi.fn(async () => undefined);
    dbMock.insert.mockReturnValue({ values: insertValues });

    const response = await POST(
      analyticsRequest(
        {
          eventName: "page_view",
          visitorId: "missing-origin-visitor",
          path: "/",
        },
        { origin: "", referer: "" }
      )
    );

    expect(response.status).toBe(403);
    expect(insertValues).not.toHaveBeenCalled();
  });

  it("rate limits analytics by client address even when visitor ids change", async () => {
    const insertValues = vi.fn(async () => undefined);
    dbMock.insert.mockReturnValue({ values: insertValues });

    let response: Response | null = null;
    for (let i = 0; i < 121; i++) {
      response = await POST(
        analyticsRequest(
          {
            eventName: "page_view",
            visitorId: `forged-visitor-${i}`,
            path: "/",
          },
          { "x-forwarded-for": "203.0.113.10" }
        )
      );
    }

    expect(response?.status).toBe(429);
  });

  it("ignores the client-supplied start of X-Forwarded-For", async () => {
    dbMock.insert.mockReturnValue({ values: vi.fn(async () => undefined) });

    const response = await postRepeatedly(ANALYTICS_EVENT_RATE_LIMIT + 1, (i) => ({
      visitorId: `rotating-visitor-${i}`,
      headers: { "x-forwarded-for": `10.0.0.${i % 250}, 198.51.100.7` },
    }));

    expect(response?.status).toBe(429);
  });

  it("keys on the edge-set X-Real-IP over X-Forwarded-For", async () => {
    dbMock.insert.mockReturnValue({ values: vi.fn(async () => undefined) });

    const response = await postRepeatedly(ANALYTICS_EVENT_RATE_LIMIT + 1, (i) => ({
      visitorId: `real-ip-visitor-${i}`,
      headers: { "x-real-ip": "198.51.100.8", "x-forwarded-for": `10.1.0.${i % 250}` },
    }));

    expect(response?.status).toBe(429);
  });

  it("caps the total accepted per process when addresses and visitors both rotate", async () => {
    const insertValues = vi.fn(async () => undefined);
    dbMock.insert.mockReturnValue({ values: insertValues });

    const response = await postRepeatedly(ANALYTICS_TOTAL_RATE_LIMIT + 1, (i) => ({
      visitorId: `spread-visitor-${i}`,
      headers: { "x-real-ip": `192.0.${Math.floor(i / 250)}.${i % 250}` },
    }));

    expect(response?.status).toBe(429);
    expect(insertValues).toHaveBeenCalledTimes(ANALYTICS_TOTAL_RATE_LIMIT);
  });
});
