import { Compass } from "lucide-react";
import type { RankedCount } from "@/lib/growth-analytics";
import { EmptyNote, SectionCard } from "./section-card";

function RankedBars({ title, entries }: { title: string; entries: RankedCount[] }) {
  const max = Math.max(1, ...entries.map((entry) => entry.signups));
  return (
    <div>
      <h3 className="text-sm font-semibold text-stone-900">{title}</h3>
      <ol className="mt-3 space-y-3">
        {entries.map((entry) => (
          <li key={entry.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-stone-700" title={entry.label}>
                {entry.label}
              </span>
              <span className="num shrink-0 font-semibold text-stone-900">{entry.signups}</span>
            </div>
            <div className="mt-1.5 h-2 rounded-r-[4px] bg-sage-50">
              <div
                className="h-full rounded-r-[4px] bg-sage-500"
                style={{ width: `${(entry.signups / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function SignupSources({
  sources,
  landingPages,
  cohortDays,
}: {
  sources: RankedCount[];
  landingPages: RankedCount[];
  cohortDays: number;
}) {
  return (
    <SectionCard
      id="signup-sources-title"
      icon={Compass}
      title="Where sign-ups come from"
      description={`First recorded visit for people who joined in the last ${cohortDays} days, across every browser they signed in on. Campaign tags (utm_source) win over the referring site.`}
    >
      {sources.length === 0 ? (
        <EmptyNote>No sign-ups in the last {cohortDays} days yet.</EmptyNote>
      ) : (
        <div className="mt-5 grid gap-8 sm:grid-cols-2">
          <RankedBars title="Source" entries={sources} />
          {landingPages.length > 0 && <RankedBars title="Landing page" entries={landingPages} />}
        </div>
      )}
    </SectionCard>
  );
}
