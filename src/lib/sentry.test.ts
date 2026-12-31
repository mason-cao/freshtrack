import { eventFiltersIntegration, type ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import { browserSentryOptions, sentryOptions } from "./sentry";

const SITE = "https://myfreshtrack.app";
const TRANSLATE = `app:///_/translate_http/_/js/k=translate_http.tr.en_GB/m=el_main`;

/** Whether the browser SDK would send an error whose innermost frame comes last. */
function isReported(filenames: string[]): boolean {
  const event = {
    type: undefined,
    exception: {
      values: [{ type: "Error", value: "boom", stacktrace: { frames: filenames.map((filename) => ({ filename })) } }],
    },
  } as ErrorEvent;
  const { processEvent } = eventFiltersIntegration(browserSentryOptions);
  const client = { getOptions: () => ({}) } as unknown as Parameters<NonNullable<typeof processEvent>>[2];
  return processEvent!(event, {}, client) !== null;
}

describe("browserSentryOptions", () => {
  it("reports errors thrown by the app's own bundles", () => {
    expect(isReported([`${SITE}/_next/static/chunks/main.js`])).toBe(true);
    expect(isReported(["app:///_next/static/chunks/main.js"])).toBe(true);
    expect(isReported([`${SITE}/_next/static/chunks/main.js`, "[native code]"])).toBe(true);
  });

  it("reports errors that have no stack to judge by", () => {
    expect(isReported([])).toBe(true);
  });

  it("ignores scripts that browsers and translators inject into the page", () => {
    expect(isReported([TRANSLATE, TRANSLATE, "<anonymous>"])).toBe(false);
    expect(isReported(["app:///foods/milk", "app:///foods/milk"])).toBe(false);
    expect(isReported([`${SITE}/`])).toBe(false);
    expect(isReported(["undefined"])).toBe(false);
  });

  it("does not filter server errors, whose files live elsewhere", () => {
    expect(sentryOptions).not.toHaveProperty("allowUrls");
  });
});
