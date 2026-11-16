import { CalendarRange } from "lucide-react";
import { niceAxisMax, type WeeklyActive } from "@/lib/growth-analytics";
import { formatDay, formatNumber } from "./format";
import { SectionCard } from "./section-card";

function StatTile({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div>
      <dt className="text-sm text-stone-500">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tracking-tight text-stone-900">
        {formatNumber(value)}
      </dd>
      <dd className="text-xs text-stone-500">{detail}</dd>
    </div>
  );
}

function weekSummary(week: WeeklyActive, isCurrent: boolean): string {
  const newUsers = week.activeUsers - week.returningUsers;
  return `Week of ${formatDay(week.weekStart)}${isCurrent ? " (so far)" : ""}: ${week.activeUsers} active, ${week.returningUsers} returning, ${newUsers} new`;
}

export function WeeklyActiveChart({ weeks }: { weeks: WeeklyActive[] }) {
  const lastFull = weeks.at(-2);
  const beforeLastFull = weeks.at(-3);
  const axisMax = niceAxisMax(Math.max(0, ...weeks.map((week) => week.activeUsers)));
  const ticks = axisMax % 2 === 0 ? [axisMax, axisMax / 2, 0] : [axisMax, 0];
  const delta = lastFull && beforeLastFull ? lastFull.activeUsers - beforeLastFull.activeUsers : 0;

  return (
    <SectionCard
      id="weekly-active-title"
      icon={CalendarRange}
      title="Weekly active users"
      description="Signed-in people who opened the app or changed their pantry each week (Monday start, UTC)."
    >
      {lastFull && (
        <dl className="mt-5 grid grid-cols-2 gap-4">
          <StatTile
            label="Active last week"
            value={lastFull.activeUsers}
            detail={`${delta >= 0 ? "+" : "−"}${Math.abs(delta)} vs the week before`}
          />
          <StatTile
            label="Returning last week"
            value={lastFull.returningUsers}
            detail="joined before that week"
          />
        </dl>
      )}

      <div className="mt-6 flex gap-2">
        {/* Y axis: clean ticks on recessive hairlines. */}
        <div className="num flex h-40 w-6 shrink-0 flex-col justify-between text-right text-[11px] leading-none text-stone-500" aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {tick}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-40">
            {ticks.map((tick) => (
              <div
                key={tick}
                className="absolute inset-x-0 border-t border-warm-100"
                style={{ bottom: `${(tick / axisMax) * 100}%` }}
                aria-hidden="true"
              />
            ))}
            <ol className="relative flex h-full items-end gap-[2px]" aria-label="Weekly active users, last 12 weeks">
              {weeks.map((week, index) => {
                const isCurrent = index === weeks.length - 1;
                const height = (week.activeUsers / axisMax) * 100;
                const summary = weekSummary(week, isCurrent);
                return (
                  <li
                    key={week.weekStart}
                    tabIndex={0}
                    aria-label={summary}
                    className="group relative flex h-full flex-1 cursor-default items-end justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-sage-500/40"
                  >
                    {isCurrent && week.activeUsers > 0 && (
                      <span
                        className="num absolute text-[11px] font-semibold text-stone-700"
                        style={{ bottom: `calc(${height}% + 4px)` }}
                        aria-hidden="true"
                      >
                        {week.activeUsers}
                      </span>
                    )}
                    <span
                      className={`w-full max-w-6 rounded-t-[4px] transition-colors ${
                        isCurrent ? "bg-sage-300 group-hover:bg-sage-400" : "bg-sage-500 group-hover:bg-sage-600"
                      }`}
                      style={{ height: `${height}%` }}
                      aria-hidden="true"
                    />
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute bottom-full z-20 mb-2 hidden w-max max-w-48 -translate-x-1/2 rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs leading-5 text-white shadow-warm-lg group-hover:block group-focus-visible:block"
                      style={{ left: "50%" }}
                    >
                      <span className="num block font-semibold">{week.activeUsers} active</span>
                      <span className="block text-white/80">
                        {week.returningUsers} returning · {week.activeUsers - week.returningUsers} new
                      </span>
                      <span className="block text-white/80">
                        Week of {formatDay(week.weekStart)}
                        {isCurrent ? " (so far)" : ""}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="mt-2 flex gap-[2px]" aria-hidden="true">
            {weeks.map((week, index) => (
              <span
                key={week.weekStart}
                className={`flex-1 text-center text-[10px] leading-none text-stone-500 ${
                  index % 2 === (weeks.length - 1) % 2 ? "" : "invisible sm:visible"
                }`}
              >
                {formatDay(week.weekStart).replace(" ", "\u00a0")}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-3 text-xs text-stone-500">The lighter bar is the current week so far.</p>

      <details className="mt-4 rounded-xl border border-warm-100">
        <summary className="cursor-pointer px-4 py-2.5 text-sm font-medium text-stone-700">
          Show as table
        </summary>
        <div className="overflow-x-auto border-t border-warm-100">
          <table className="w-full min-w-[360px] text-left text-sm">
            <caption className="sr-only">Weekly active, returning, and new users</caption>
            <thead className="text-xs uppercase tracking-[0.12em] text-stone-500">
              <tr>
                <th scope="col" className="px-4 py-2 font-semibold">Week of</th>
                <th scope="col" className="px-4 py-2 text-right font-semibold">Active</th>
                <th scope="col" className="px-4 py-2 text-right font-semibold">Returning</th>
                <th scope="col" className="px-4 py-2 text-right font-semibold">New</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warm-100">
              {[...weeks].reverse().map((week) => (
                <tr key={week.weekStart}>
                  <th scope="row" className="px-4 py-2 font-medium text-stone-900">
                    {formatDay(week.weekStart)}
                  </th>
                  <td className="num px-4 py-2 text-right text-stone-700">{week.activeUsers}</td>
                  <td className="num px-4 py-2 text-right text-stone-700">{week.returningUsers}</td>
                  <td className="num px-4 py-2 text-right text-stone-700">
                    {week.activeUsers - week.returningUsers}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </SectionCard>
  );
}
