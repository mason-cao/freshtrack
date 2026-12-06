"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { WasteRateRing } from "@/components/stats/waste-rate-ring";
import { ChartErrorBoundary } from "@/components/stats/chart-error-boundary";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  DollarSign,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { fetchJson } from "@/lib/api-client";
import { subscribeToPantryUpdates } from "@/lib/pantry-events";
import { ErrorState, LoadingState } from "@/components/ui/async-state";

import { getUseRate, type StatsSummary } from "@/lib/stats-summary";
import { useHydrated } from "@/hooks/use-hydrated";
import { useResource } from "@/hooks/use-resource";

const loadStats = (signal: AbortSignal) => fetchJson<StatsSummary>("/api/stats", { signal });

// The charting library is the heaviest code on this page, so it ships as its
// own chunk instead of holding up the first render. dynamic() only fetches that
// chunk when the chart first renders, which is after the stats arrive, so the
// page also starts the download on mount (see StatsPage).
const MonthlyBarChart = dynamic(
  () => import("@/components/stats/monthly-bar-chart").then((module) => module.MonthlyBarChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[300px] xl:h-[420px] 2xl:h-[500px]" />,
  }
);

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.15 },
  },
};

const cell = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 260, damping: 30 },
  },
};

export function StatsView({ initialStats }: { initialStats?: StatsSummary }) {
  const { data: stats, loading, error, refresh } = useResource(loadStats, {
    subscribe: subscribeToPantryUpdates,
    initialData: initialStats,
  });
  const hydrated = useHydrated();

  // Download the chart chunk alongside the stats request. A failure here is
  // left to surface when the chart renders, inside its error boundary.
  useEffect(() => {
    import("@/components/stats/monthly-bar-chart").catch(() => {});
  }, []);

  // Server data waits for the browser so the page draws the same way either way.
  if (!hydrated || (loading && !stats)) {
    return <LoadingState label="Loading statistics" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refresh} />;
  }

  if (!stats) {
    return null;
  }

  const useRate = getUseRate(stats.totals.consumed, stats.totals.wasted);
  const latestMonth = stats.monthly.at(-1);
  const previousMonth = stats.monthly.at(-2);
  // Listed months always have logged actions, so their rates are never null.
  const useRateDelta =
    latestMonth && previousMonth
      ? (getUseRate(latestMonth.consumed, latestMonth.wasted) ?? 0) -
        (getUseRate(previousMonth.consumed, previousMonth.wasted) ?? 0)
      : null;
  const latestActions = latestMonth
    ? latestMonth.consumed + latestMonth.wasted
    : stats.totals.consumed + stats.totals.wasted;
  const latestWasteCost = latestMonth?.wastedCost ?? stats.totals.wastedCost;

  const headlineQualifier =
    useRate === null
      ? "Mark items used or wasted to start your ledger."
      : useRate >= 85
        ? "Most of what you logged became meals, not waste."
        : useRate >= 65
          ? "More than half of your logged food found a meal."
          : "There's room to use more of what you log.";

  return (
    <div className="space-y-6 xl:space-y-8">
      {/* Editorial hero */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
        className="relative overflow-hidden rounded-3xl border border-warm-100 bg-warm-white p-6 shadow-warm sm:p-8 xl:p-10"
      >
        <h1 className="eyebrow text-stone-500">
          Statistics · {stats.monthly.length > 0
            ? `${stats.monthly.length} active month${stats.monthly.length === 1 ? "" : "s"}`
            : "no activity yet"}
        </h1>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.3fr_auto] lg:gap-10">
          <div>
            <p className="eyebrow text-sage-700">Use rate</p>
            <div className="mt-3 flex items-end gap-2">
              <motion.span
                initial={{ scale: 1.03, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  duration: 0.55,
                  ease: [0.16, 1, 0.3, 1],
                  delay: 0.18,
                }}
                className="num font-bold leading-[0.85] tracking-[-0.03em] text-stone-900 text-[clamp(3.5rem,9vw,6rem)]"
              >
                {useRate === null ? "—" : <AnimatedNumber value={useRate} />}
              </motion.span>
              {useRate !== null && (
                <span className="pb-3 text-3xl font-semibold text-stone-400">
                  %
                </span>
              )}
            </div>

            {previousMonth && useRateDelta !== null && (
              <div className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium">
                {useRateDelta >= 0 ? (
                  <ArrowUpRight className="h-4 w-4 text-sage-600" />
                ) : (
                  <ArrowDownRight className="h-4 w-4 text-terracotta-500" />
                )}
                <span
                  className={
                    useRateDelta >= 0
                      ? "text-sage-700"
                      : "text-terracotta-600"
                  }
                >
                  {Math.abs(useRateDelta)} pts
                </span>
                <span className="text-stone-500">
                  vs. {previousMonth.monthLabel}
                </span>
              </div>
            )}

            <p className="mt-4 max-w-md text-base leading-7 text-stone-600 xl:text-lg xl:leading-8">
              {headlineQualifier}
            </p>
          </div>

          <div className="flex justify-center lg:justify-end lg:pt-2">
            <WasteRateRing
              rate={useRate === null ? null : stats.totals.wasteRate}
            />
          </div>
        </div>

        {/* Hairline + inline ledger row */}
        <div className="mt-8 border-t border-warm-100 pt-6 xl:mt-10 xl:pt-7">
          <motion.dl
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 gap-y-6 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-warm-100"
          >
            <motion.div
              variants={cell}
              className="sm:px-5 sm:first:pl-0 sm:last:pr-0"
            >
              <dt className="eyebrow text-stone-500">Consumed</dt>
              <dd className="num mt-2 text-3xl font-bold tracking-[-0.02em] text-stone-900 xl:text-4xl">
                <AnimatedNumber value={stats.totals.consumed} />
              </dd>
              <dd className="mt-1 text-xs text-stone-500">
                {formatCurrency(stats.totals.consumedCost)} value
              </dd>
            </motion.div>

            <motion.div variants={cell} className="sm:px-5">
              <dt className="eyebrow text-stone-500">Wasted</dt>
              <dd className="num mt-2 text-3xl font-bold tracking-[-0.02em] text-stone-900 xl:text-4xl">
                <AnimatedNumber value={stats.totals.wasted} />
              </dd>
              <dd className="mt-1 text-xs text-stone-500">
                {formatCurrency(stats.totals.wastedCost)} lost
              </dd>
            </motion.div>

            <motion.div variants={cell} className="sm:px-5">
              <dt className="eyebrow text-amber-700">Saved</dt>
              <dd className="num mt-2 text-3xl font-bold tracking-[-0.02em] text-amber-700 xl:text-4xl">
                {formatCurrency(stats.totals.moneySaved)}
              </dd>
              <dd className="mt-1 text-xs text-stone-500">
                total value consumed
              </dd>
            </motion.div>

            <motion.div variants={cell} className="sm:px-5 sm:last:pr-0">
              <dt className="eyebrow text-stone-500">
                {latestMonth?.monthLabel ?? "This month"}
              </dt>
              <dd className="num mt-2 text-3xl font-bold tracking-[-0.02em] text-stone-900 xl:text-4xl">
                <AnimatedNumber value={latestActions} />
              </dd>
              <dd className="mt-1 text-xs text-stone-500">
                actions · {formatCurrency(latestWasteCost)} wasted
              </dd>
            </motion.div>
          </motion.dl>
        </div>
      </motion.section>

      {/* Charts */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:gap-8"
      >
        <Card className="overflow-hidden border border-warm-100 shadow-warm">
          <CardHeader className="border-b border-warm-100 bg-warm-white">
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>Consumption vs Waste</CardTitle>
                <CardDescription className="mt-1">
                  Monthly item outcomes over time
                </CardDescription>
              </div>
              <div className="rounded-lg bg-sage-50 p-2">
                <BarChart3 className="h-4 w-4 text-sage-600" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-5 xl:p-6">
            <ChartErrorBoundary>
              <MonthlyBarChart data={stats.monthly} variant="items" />
            </ChartErrorBoundary>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border border-warm-100 shadow-warm">
          <CardHeader className="border-b border-warm-100 bg-warm-white">
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>Cost Breakdown</CardTitle>
                <CardDescription className="mt-1">
                  Value saved compared with value wasted
                </CardDescription>
              </div>
              <div className="rounded-lg bg-amber-50 p-2">
                <DollarSign className="h-4 w-4 text-amber-600" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-5 xl:p-6">
            <ChartErrorBoundary>
              <MonthlyBarChart data={stats.monthly} variant="value" />
            </ChartErrorBoundary>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
