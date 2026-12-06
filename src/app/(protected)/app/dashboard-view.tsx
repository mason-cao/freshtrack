"use client";

import { motion } from "framer-motion";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { MetricCards } from "@/components/dashboard/metric-cards";
import { NeedsAttention } from "@/components/dashboard/needs-attention";
import { StreakBadge } from "@/components/dashboard/streak-badge";
import { TryTonightCard } from "@/components/dashboard/try-tonight-card";
import { WeeklyHero } from "@/components/dashboard/weekly-hero";
import { useCurrentUserName } from "@/components/layout/current-user";
import { ErrorState } from "@/components/ui/async-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { useResource } from "@/hooks/use-resource";
import { fetchJson } from "@/lib/api-client";
import { toDateInputValue } from "@/lib/dates";
import { getDaysUntilExpiry } from "@/lib/freshness";
import { greetingName } from "@/lib/greeting";
import { notifyPantryUpdated, subscribeToPantryUpdates } from "@/lib/pantry-events";
import type { DashboardData } from "@/db/page-data";
import type { PantryItem } from "@/lib/pantry";
import type { Recipe } from "@/lib/recipes";
import type { StatsSummary } from "@/lib/stats-summary";

async function loadDashboard(signal: AbortSignal): Promise<DashboardData> {
  const [items, stats, recipes] = await Promise.all([
    fetchJson<PantryItem[]>("/api/items", { signal }),
    fetchJson<StatsSummary>("/api/stats", { signal }),
    fetchJson<Recipe[]>("/api/recipes/suggestions?limit=1", { signal }),
  ]);
  return { items, stats, recipe: recipes[0] ?? null };
}

export function DashboardView({ initialData }: { initialData?: DashboardData }) {
  const { data, loading, error, refresh } = useResource(loadDashboard, {
    subscribe: subscribeToPantryUpdates,
    initialData,
  });
  const hydrated = useHydrated();
  const { items = [], stats, recipe } = data ?? {};
  const userName = useCurrentUserName();

  // Server data waits for the browser, whose clock decides what's expiring.
  if (!hydrated || (loading && !data)) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refresh} />;
  }

  // The API returns items soonest-to-expire first.
  const expiringWithin = (days: number) =>
    items.filter((item) => {
      const daysLeft = getDaysUntilExpiry(item.expirationDate);
      return daysLeft >= 0 && daysLeft <= days;
    });
  const expiringSoon = expiringWithin(2);
  const expiringCount = expiringWithin(5).length;

  // Scope the hero ledger to the current month; fall back to all-time totals
  // until this month has any logged activity.
  const currentMonthKey = toDateInputValue().slice(0, 7);
  const currentMonth = stats?.monthly.find((m) => m.month === currentMonthKey);
  const heroLedger = currentMonth
    ? {
        used: currentMonth.consumed,
        wasted: currentMonth.wasted,
        saved: Math.round(currentMonth.consumedCost),
        periodLabel: `This month · ${currentMonth.monthLabel}`,
        periodPhrase: "this month",
      }
    : {
        used: stats?.totals.consumed ?? 0,
        wasted: stats?.totals.wasted ?? 0,
        saved: Math.round(stats?.totals.moneySaved ?? 0),
        periodLabel: "All-time ledger",
        periodPhrase: "so far",
      };

  return (
    <div className="space-y-6 xl:space-y-0 xl:grid xl:grid-cols-12 xl:gap-6">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="flex items-start justify-between pt-2 xl:col-span-12"
      >
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold tracking-tight text-stone-900">
            Good {getGreeting()}, {greetingName(userName)}!
          </h1>
          <p className="mt-1 text-sm xl:text-base text-stone-500">
            {items.length === 0
              ? "Your pantry is empty. Add some items!"
              : `Tracking ${items.length} item${items.length !== 1 ? "s" : ""} in your pantry`}
          </p>
        </div>
        <StreakBadge usedCount={stats?.totals.consumed ?? 0} />
      </motion.div>

      {stats && (
        <div className="xl:col-span-12">
          <WeeklyHero
            used={heroLedger.used}
            wasted={heroLedger.wasted}
            saved={heroLedger.saved}
            periodLabel={heroLedger.periodLabel}
            periodPhrase={heroLedger.periodPhrase}
          />
        </div>
      )}

      <div className="xl:col-span-7 space-y-6">
        <MetricCards
          items={items}
          useRate={stats ? 100 - stats.totals.wasteRate : 0}
          expiringCount={expiringCount}
          hasHistory={Boolean(
            stats && stats.totals.consumed + stats.totals.wasted > 0
          )}
        />

        <NeedsAttention items={expiringSoon} onAction={notifyPantryUpdated} />
      </div>

      {recipe && <TryTonightCard recipe={recipe} />}
    </div>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
}
