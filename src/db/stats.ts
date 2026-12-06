import { count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, wasteLog } from "@/db/schema";
import { buildStatsSummary, type StatsAggregateRow, type StatsSummary } from "@/lib/stats-summary";
import { DEFAULT_TIME_ZONE, resolveTimeZone } from "@/lib/time-zone";

// Postgres's answer to a zone name it does not know.
const INVALID_PARAMETER_VALUE = "22023";

function isUnknownTimeZoneError(error: unknown): boolean {
  const { code, cause } = (error ?? {}) as { code?: unknown; cause?: { code?: unknown } };
  return code === INVALID_PARAMETER_VALUE || cause?.code === INVALID_PARAMETER_VALUE;
}

function monthlyRows(userId: string, timeZone: string) {
  // logged_at holds the server session's wall-clock time (UTC on Railway);
  // reading it as timestamptz and shifting to the user's zone puts an action
  // late on the last of the month in that month, as the dashboard expects.
  const month = sql<string>`to_char(${wasteLog.loggedAt}::timestamptz at time zone ${timeZone}, 'YYYY-MM')`;

  return db
    .select({
      month,
      action: wasteLog.action,
      itemCount: count(wasteLog.id),
      costTotal: sql<number>`coalesce(sum(${wasteLog.costEstimate}), 0)`,
    })
    .from(wasteLog)
    .where(eq(wasteLog.userId, userId))
    // By position: repeating the expression would bind the zone twice, and
    // Postgres would not see the two copies as the same grouping.
    .groupBy(sql`1`, wasteLog.action)
    .orderBy(sql`1`);
}

/** Consumed and wasted totals per month, with months taken in the user's time zone. */
export async function getMonthlyStatsRows(userId: string): Promise<StatsAggregateRow[]> {
  const [user] = await db
    .select({ timeZone: users.timeZone })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const timeZone = resolveTimeZone(user?.timeZone);

  try {
    return await monthlyRows(userId, timeZone);
  } catch (error) {
    // The browser's zone list can be newer than the database's; count in the
    // default zone rather than fail the page.
    if (timeZone === DEFAULT_TIME_ZONE || !isUnknownTimeZoneError(error)) throw error;
    return monthlyRows(userId, DEFAULT_TIME_ZONE);
  }
}

/** The Stats page's summary: totals and months in the user's time zone. */
export async function getStatsSummary(userId: string): Promise<StatsSummary> {
  return buildStatsSummary(await getMonthlyStatsRows(userId));
}
