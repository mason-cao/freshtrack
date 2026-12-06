import { listActiveItems } from "@/db/items";
import { loadInitialData } from "@/lib/initial-data";
import { getCurrentUserId } from "@/lib/session";
import { PantryView } from "./pantry-view";

export default async function PantryPage() {
  const initialItems = await loadInitialData(async () => listActiveItems(await getCurrentUserId()));
  return <PantryView initialItems={initialItems} />;
}
