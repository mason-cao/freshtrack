import { getDashboardData } from "@/db/page-data";
import { loadInitialData } from "@/lib/initial-data";
import { getCurrentUserId } from "@/lib/session";
import { DashboardView } from "./dashboard-view";

export default async function DashboardPage() {
  const initialData = await loadInitialData(async () => getDashboardData(await getCurrentUserId()));
  return <DashboardView initialData={initialData} />;
}
