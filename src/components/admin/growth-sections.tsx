import type { GrowthSnapshot } from "@/db/growth-analytics";
import { ActivationMilestones } from "./activation-milestones";
import { RetentionTable } from "./retention-table";
import { SignupSources } from "./signup-sources";
import { WeeklyActiveChart } from "./weekly-active-chart";

export function GrowthSections({ growth }: { growth: GrowthSnapshot }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <ActivationMilestones funnel={growth.funnel} cohortDays={growth.cohortDays} />
        <WeeklyActiveChart weeks={growth.weeklyActive} />
      </div>
      <RetentionTable rows={growth.retention} />
      <SignupSources
        sources={growth.signupSources}
        landingPages={growth.signupLandingPages}
        cohortDays={growth.cohortDays}
      />
    </div>
  );
}
