import { NextResponse } from "next/server";
import { getMonthlyStatsRows } from "@/db/stats";
import { buildStatsSummary } from "@/lib/stats-summary";
import { getCurrentUserId } from "@/lib/session";

export async function GET() {
  const userId = await getCurrentUserId();
  return NextResponse.json(buildStatsSummary(await getMonthlyStatsRows(userId)));
}
