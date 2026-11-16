import { Sprout } from "lucide-react";
import type { ActivationFunnel } from "@/db/growth-analytics";
import { percentOf } from "@/lib/growth-analytics";
import { formatNumber, formatPercent } from "./format";
import { EmptyNote, SectionCard } from "./section-card";

// Ordinal sage ramp (validated light→dark): deeper milestones read darker.
const MILESTONE_FILLS = ["bg-sage-300", "bg-sage-400", "bg-sage-500", "bg-sage-600", "bg-sage-700"];

function MeterRow({
  label,
  count,
  percent,
  fill,
}: {
  label: string;
  count: string;
  percent: number | null;
  fill: string;
}) {
  return (
    <li className="py-2.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-stone-700">{label}</span>
        <span className="flex items-baseline gap-3">
          <span className="num text-stone-500">{count}</span>
          <span className="num w-11 text-right font-semibold text-stone-900">
            {formatPercent(percent)}
          </span>
        </span>
      </div>
      {/* Meter: same-ramp track, 4px rounded data end, square at the baseline. */}
      <div className="mt-2 h-3 overflow-hidden rounded-r-[4px] bg-sage-50">
        <div
          className={`h-full rounded-r-[4px] ${fill}`}
          style={{ width: `${Math.min(100, percent ?? 0)}%` }}
        />
      </div>
    </li>
  );
}

export function ActivationMilestones({ funnel, cohortDays }: { funnel: ActivationFunnel; cohortDays: number }) {
  const steps = [
    { label: "Signed up", value: funnel.signedUp },
    { label: "Added an item", value: funnel.addedItem },
    { label: "Added 5+ items", value: funnel.addedFiveItems },
    { label: "Marked an item used or wasted", value: funnel.loggedOutcome },
  ];

  return (
    <SectionCard
      id="activation-title"
      icon={Sprout}
      title="New-user milestones"
      description={`Of the people who joined in the last ${cohortDays} days, how many reached each step.`}
    >
      {funnel.signedUp === 0 ? (
        <EmptyNote>No sign-ups in the last {cohortDays} days yet.</EmptyNote>
      ) : (
        <>
          <ol className="mt-4 divide-y divide-warm-100">
            {steps.map((step, index) => (
              <MeterRow
                key={step.label}
                label={step.label}
                count={formatNumber(step.value)}
                percent={percentOf(step.value, funnel.signedUp)}
                fill={MILESTONE_FILLS[index]}
              />
            ))}
          </ol>
          <div className="mt-3 border-t border-warm-200 pt-3">
            <ol>
              <MeterRow
                label="Came back on a later day in their first week"
                count={`${formatNumber(funnel.returnedWeek1)} of ${formatNumber(funnel.week1Eligible)}`}
                percent={percentOf(funnel.returnedWeek1, funnel.week1Eligible)}
                fill={MILESTONE_FILLS[4]}
              />
            </ol>
            <p className="text-xs leading-5 text-stone-500">
              Counts only people who joined 8+ days ago, so everyone measured has had a full week.
            </p>
          </div>
        </>
      )}
    </SectionCard>
  );
}
