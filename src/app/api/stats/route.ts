import { NextResponse } from "next/server";
import { getStatsSummary } from "@/db/stats";
import { getCurrentUserId } from "@/lib/session";

export async function GET() {
  return NextResponse.json(await getStatsSummary(await getCurrentUserId()));
}
