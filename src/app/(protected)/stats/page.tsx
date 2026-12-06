import { getStatsSummary } from "@/db/stats";
import { loadInitialData } from "@/lib/initial-data";
import { getCurrentUserId } from "@/lib/session";
import { StatsView } from "./stats-view";

export default async function StatsPage() {
  const initialStats = await loadInitialData(async () => getStatsSummary(await getCurrentUserId()));
  return <StatsView initialStats={initialStats} />;
}
