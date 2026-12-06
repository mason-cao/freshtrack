import { beforeEach, describe, expect, it, vi } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";

const select = vi.hoisted(() => vi.fn());
vi.mock("@/db", () => ({ db: { select } }));
import { getMonthlyStatsRows } from "./stats";

const dialect = new PgDialect();
const rows = [{ month: "2026-11", action: "consumed", itemCount: 2, costTotal: 6 }];

/** The user lookup returns `timeZone`; each monthly query then takes the next outcome. */
function mockQueries(timeZone: string | null, ...outcomes: Array<() => Promise<unknown>>) {
  const monthFields: SQL[] = [];
  const groupBy = vi.fn(() => ({ orderBy: () => outcomes.shift()!() }));
  select
    .mockReturnValueOnce({ from: () => ({ where: () => ({ limit: async () => [{ timeZone }] }) }) })
    .mockImplementation((fields: { month: SQL }) => {
      monthFields.push(fields.month);
      return { from: () => ({ where: () => ({ groupBy }) }) };
    });
  const zones = () => monthFields.map((month) => dialect.sqlToQuery(month).params[0]);
  return { zones, groupBy };
}

beforeEach(() => {
  select.mockReset();
});

describe("getMonthlyStatsRows", () => {
  it("counts months in the user's saved time zone, grouping by position", async () => {
    const { zones, groupBy } = mockQueries("Asia/Tokyo", async () => rows);

    await expect(getMonthlyStatsRows("owner")).resolves.toEqual(rows);
    expect(zones()).toEqual(["Asia/Tokyo"]);
    expect(dialect.sqlToQuery((groupBy.mock.calls[0] as unknown as [SQL])[0]).sql).toBe("1");
  });

  it("uses the default zone until the browser has reported one", async () => {
    const { zones } = mockQueries(null, async () => rows);
    await getMonthlyStatsRows("owner");
    expect(zones()).toEqual(["America/New_York"]);
  });

  it("falls back to the default zone when Postgres does not know the user's", async () => {
    const unknownZone = Object.assign(new Error("Failed query"), { cause: { code: "22023" } });
    const { zones } = mockQueries("Asia/Kolkata", () => Promise.reject(unknownZone), async () => rows);

    await expect(getMonthlyStatsRows("owner")).resolves.toEqual(rows);
    expect(zones()).toEqual(["Asia/Kolkata", "America/New_York"]);
  });

  it("does not retry other database errors", async () => {
    const outage = Object.assign(new Error("Failed query"), { cause: { code: "57P01" } });
    const { zones } = mockQueries("Asia/Kolkata", () => Promise.reject(outage));

    await expect(getMonthlyStatsRows("owner")).rejects.toBe(outage);
    expect(zones()).toEqual(["Asia/Kolkata"]);
  });
});
