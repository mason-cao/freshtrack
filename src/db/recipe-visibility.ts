import { eq, isNull, or } from "drizzle-orm";
import { recipes } from "./schema";

/** Global catalog recipes plus the user's own. */
export function visibleRecipeWhere(currentUserId: string) {
  return or(isNull(recipes.userId), eq(recipes.userId, currentUserId));
}
