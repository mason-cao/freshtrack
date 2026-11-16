import { NextRequest, NextResponse } from "next/server";
import { getExpiringItemNames, suggestRecipes } from "@/db/recipes";
import { RECIPE_SUGGESTION_LIMIT } from "@/lib/recipe-results";
import { getCurrentUserId } from "@/lib/session";

export async function GET(request: NextRequest) {
  const userId = await getCurrentUserId();
  const requested = Number(request.nextUrl.searchParams.get("limit"));
  const limit =
    Number.isInteger(requested) && requested > 0
      ? Math.min(requested, RECIPE_SUGGESTION_LIMIT)
      : RECIPE_SUGGESTION_LIMIT;

  const expiringNames = await getExpiringItemNames(userId);
  return NextResponse.json(await suggestRecipes(userId, expiringNames, limit));
}
