import { NextRequest, NextResponse } from "next/server";
import { getExpiringItemNames, searchRecipes } from "@/db/recipes";
import { parseRecipeQuery } from "@/lib/recipe-query";
import { RECIPE_RESULT_LIMIT } from "@/lib/recipe-results";
import type { RecipeResultsResponse } from "@/lib/recipes";
import { getCurrentUserId } from "@/lib/session";

export async function GET(request: NextRequest) {
  const userId = await getCurrentUserId();
  const query = parseRecipeQuery(request.nextUrl.searchParams);
  const expiringNames = await getExpiringItemNames(userId);
  const { recipes, total } = await searchRecipes(userId, query, expiringNames);

  return NextResponse.json({
    recipes,
    total,
    limit: RECIPE_RESULT_LIMIT,
    offset: query.offset,
  } satisfies RecipeResultsResponse);
}
