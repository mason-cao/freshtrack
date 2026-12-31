import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest, type NextFetchEvent } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-auth", () => ({ default: () => ({ auth: (handler: unknown) => handler }) }));
vi.mock("@/auth.config", () => ({ authConfig: {} }));

import proxy, { config } from "./proxy";

const SITE = "https://myfreshtrack.app";
const MULTIPART = { "content-type": "multipart/form-data; boundary=x" };

async function send(path: string, method: string) {
  const response = await proxy(new NextRequest(`${SITE}${path}`, { method }), {} as NextFetchEvent);
  return response as Response;
}

function matches(path: string, headers: Record<string, string> = {}) {
  return unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: `${SITE}${path}`, headers });
}

describe("proxy", () => {
  it("rejects posts to pages, which have nothing to receive them", async () => {
    for (const path of ["/", "/foods/milk", "/app", "/nope", "/RSC/p4yuddiwvb8vysn.txt"]) {
      const response = await send(path, "POST");
      expect(response.status, path).toBe(405);
      expect(response.headers.get("allow")).toBe("GET, HEAD");
    }
  });

  it("lets the sign-in form and API routes receive posts", async () => {
    expect((await send("/login", "POST")).status).toBe(200);
    expect((await send("/api/analytics", "POST")).status).toBe(200);
    expect((await send("/api/items", "POST")).status).toBe(401);
  });

  it("still serves page views", async () => {
    expect((await send("/foods/milk", "GET")).status).toBe(200);
  });

  it("sees form posts and server action calls to paths with a dot", () => {
    expect(matches("/RSC/p4yuddiwvb8vysn.txt", MULTIPART)).toBe(true);
    expect(matches("/RSC/p4yuddiwvb8vysn.txt", { "next-action": "x" })).toBe(true);
  });

  it("skips ordinary requests for static files", () => {
    expect(matches("/icon.svg")).toBe(false);
    expect(matches("/_next/static/chunks/main.js")).toBe(false);
  });
});
