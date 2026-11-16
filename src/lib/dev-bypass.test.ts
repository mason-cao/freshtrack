import { describe, expect, it } from "vitest";
import { isAuthDevBypassEnabled } from "./dev-bypass";

describe("isAuthDevBypassEnabled", () => {
  it("requires both development mode and the explicit flag", () => {
    expect(isAuthDevBypassEnabled({ NODE_ENV: "development", AUTH_DEV_BYPASS: "1" })).toBe(true);
    expect(isAuthDevBypassEnabled({ NODE_ENV: "development" })).toBe(false);
    expect(isAuthDevBypassEnabled({ NODE_ENV: "development", AUTH_DEV_BYPASS: "true" })).toBe(false);
  });

  it("is never honored in production or test builds", () => {
    expect(isAuthDevBypassEnabled({ NODE_ENV: "production", AUTH_DEV_BYPASS: "1" })).toBe(false);
    expect(isAuthDevBypassEnabled({ NODE_ENV: "test", AUTH_DEV_BYPASS: "1" })).toBe(false);
  });
});
