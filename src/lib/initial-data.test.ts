import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

const captureException = vi.hoisted(() => vi.fn());
vi.mock("@sentry/nextjs", () => ({ captureException }));

import { loadInitialData } from "./initial-data";

beforeEach(() => captureException.mockClear());

describe("loadInitialData", () => {
  it("returns the data as the API would send it, through JSON", async () => {
    const data = await loadInitialData(async () => ({ count: 2, at: new Date(0), skipped: undefined }));
    expect(data).toEqual({ count: 2, at: "1970-01-01T00:00:00.000Z" });
  });

  it("reports a failure and leaves the page to load in the browser", async () => {
    const error = new Error("database unavailable");
    await expect(loadInitialData(async () => { throw error; })).resolves.toBeUndefined();
    expect(captureException).toHaveBeenCalledWith(error);
  });

  it("lets Next's redirects through", async () => {
    await expect(loadInitialData(async () => redirect("/login"))).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT"),
    });
    expect(captureException).not.toHaveBeenCalled();
  });
});
