import { NextRequest, NextResponse } from "next/server";
import { getExpiringItemNames, getRecipeResults } from "@/db/recipes";
import { parseRecipeQuery } from "@/lib/recipe-query";
import { getCurrentUserId } from "@/lib/session";

export async function GET(request: NextRequest) {
  const userId = await getCurrentUserId();
  const query = parseRecipeQuery(request.nextUrl.searchParams);
  const expiringNames = await getExpiringItemNames(userId);
  return NextResponse.json(await getRecipeResults(userId, query, expiringNames));
}
