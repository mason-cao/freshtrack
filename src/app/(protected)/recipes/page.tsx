import { getRecipeCatalogData } from "@/db/page-data";
import { loadInitialData } from "@/lib/initial-data";
import { getCurrentUserId } from "@/lib/session";
import { RecipesView } from "./recipes-view";

export default async function RecipesPage() {
  const initialCatalog = await loadInitialData(async () => getRecipeCatalogData(await getCurrentUserId()));
  return <RecipesView initialCatalog={initialCatalog} />;
}
