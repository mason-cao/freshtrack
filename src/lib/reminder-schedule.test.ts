import { describe, expect, it } from "vitest";
import { isReminderDue, shouldRunReminderScheduler } from "./reminder-schedule";

// 12:30 UTC on a Monday: 08:30 in New York (EDT), 05:30 in Los Angeles, 21:30 in Tokyo.
const now = new Date("2026-09-28T12:30:00Z");

describe("isReminderDue", () => {
  it("sends once the user's morning starts", () => {
    expect(isReminderDue({ now, timeZone: "America/New_York", lastReminderOn: null })).toEqual({
      due: true,
      today: "2026-09-28",
    });
  });

  it("waits for the morning and skips late evenings", () => {
    expect(isReminderDue({ now, timeZone: "America/Los_Angeles", lastReminderOn: null }).due).toBe(false);
    expect(isReminderDue({ now, timeZone: "Asia/Tokyo", lastReminderOn: null }).due).toBe(false);
    expect(
      isReminderDue({ now: new Date("2026-09-28T11:59:00Z"), timeZone: "Asia/Tokyo", lastReminderOn: null }).due
    ).toBe(true);
  });

  it("sends at most once per local day", () => {
    expect(isReminderDue({ now, timeZone: "America/New_York", lastReminderOn: "2026-09-28" }).due).toBe(false);
    expect(isReminderDue({ now, timeZone: "America/New_York", lastReminderOn: "2026-09-27" }).due).toBe(true);
  });
});

describe("shouldRunReminderScheduler", () => {
  it("runs only in the production server, never during builds", () => {
    expect(shouldRunReminderScheduler({ NODE_ENV: "production" })).toBe(true);
    expect(
      shouldRunReminderScheduler({ NODE_ENV: "production", NEXT_PHASE: "phase-production-build" })
    ).toBe(false);
    expect(shouldRunReminderScheduler({ NODE_ENV: "development" })).toBe(false);
  });

  it("can be switched off in production or on for local testing", () => {
    expect(shouldRunReminderScheduler({ NODE_ENV: "production", REMINDER_SCHEDULER: "off" })).toBe(false);
    expect(shouldRunReminderScheduler({ NODE_ENV: "development", REMINDER_SCHEDULER: "on" })).toBe(true);
  });
});
