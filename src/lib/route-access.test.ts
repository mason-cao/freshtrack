import { describe, expect, it } from "vitest";
import { acceptsPost, isPublicPath, isStaticPublicPath } from "./route-access";

describe("isPublicPath", () => {
  it("allows public marketing, auth, and legal routes", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/privacy")).toBe(true);
    expect(isPublicPath("/terms")).toBe(true);
    expect(isPublicPath("/api/auth/signin")).toBe(true);
    expect(isPublicPath("/api/analytics")).toBe(true);
    expect(isPublicPath("/opengraph-image")).toBe(true);
    expect(isPublicPath("/twitter-image")).toBe(true);
    expect(isPublicPath("/foods")).toBe(true);
    expect(isPublicPath("/foods/avocado")).toBe(true);
    expect(isPublicPath("/unsubscribe")).toBe(true);
    expect(isPublicPath("/api/reminders/unsubscribe")).toBe(true);
  });

  it("keeps app and data routes protected", () => {
    expect(isPublicPath("/app")).toBe(false);
    expect(isPublicPath("/pantry")).toBe(false);
    expect(isPublicPath("/api/items")).toBe(false);
    expect(isPublicPath("/api/analytics/export")).toBe(false);
    expect(isPublicPath("/settings")).toBe(false);
    expect(isPublicPath("/api/account/settings")).toBe(false);
    expect(isPublicPath("/api/reminders")).toBe(false);
  });
});

describe("isStaticPublicPath", () => {
  it("identifies cacheable content routes", () => {
    expect(isStaticPublicPath("/")).toBe(true);
    expect(isStaticPublicPath("/privacy")).toBe(true);
    expect(isStaticPublicPath("/foods/avocado")).toBe(true);
  });

  it("excludes auth, app, and API routes", () => {
    expect(isStaticPublicPath("/login")).toBe(false);
    expect(isStaticPublicPath("/app")).toBe(false);
    expect(isStaticPublicPath("/api/analytics")).toBe(false);
    expect(isStaticPublicPath("/unsubscribe")).toBe(false);
  });
});

describe("acceptsPost", () => {
  it("allows only the sign-in page and API routes", () => {
    expect(acceptsPost("/login")).toBe(true);
    expect(acceptsPost("/api/items")).toBe(true);
    expect(acceptsPost("/")).toBe(false);
    expect(acceptsPost("/loginx")).toBe(false);
    expect(acceptsPost("/pantry")).toBe(false);
  });
});
