import { Repeat } from "lucide-react";
import { RETENTION_WEEK_OFFSETS, retentionShade, type RetentionRow } from "@/lib/growth-analytics";
import { formatDay, formatPercent } from "./format";
import { EmptyNote, SectionCard } from "./section-card";

// Sequential sage ramp for retention; sage-400 is skipped because neither ink
// nor white text clears 4.5:1 on it.
const RETENTION_SHADES = [
  "bg-sage-50 text-stone-900",
  "bg-sage-100 text-stone-900",
  "bg-sage-200 text-stone-900",
  "bg-sage-300 text-stone-900",
  "bg-sage-500 text-white",
  "bg-sage-600 text-white",
  "bg-sage-700 text-white",
];
const RETENTION_LEGEND = ["0%", "<15%", "15–29%", "30–44%", "45–59%", "60–79%", "80%+"];

export function RetentionTable({ rows }: { rows: RetentionRow[] }) {
  return (
    <SectionCard
      id="retention-title"
      icon={Repeat}
      title="Retention by sign-up week"
      description="Share of each week's sign-ups who were active N weeks after joining (week 1 is days 7–13). A week stays blank until someone in that group has lived through it, and only those people are counted."
    >
      {rows.length === 0 ? (
        <EmptyNote>No sign-ups in the last 8 weeks yet.</EmptyNote>
      ) : (
        <>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[520px] border-separate border-spacing-[2px] text-sm">
              <caption className="sr-only">
                Percent of each sign-up week still active in the weeks after joining
              </caption>
              <thead className="text-xs uppercase tracking-[0.12em] text-stone-500">
                <tr>
                  <th scope="col" className="px-2 py-2 text-left font-semibold">Joined</th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">People</th>
                  {RETENTION_WEEK_OFFSETS.map((offset) => (
                    <th key={offset} scope="col" className="px-2 py-2 text-center font-semibold">
                      Wk {offset}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.cohortWeek}>
                    <th scope="row" className="whitespace-nowrap px-2 py-2 text-left font-medium text-stone-900">
                      {formatDay(row.cohortWeek)}
                    </th>
                    <td className="num px-2 py-2 text-right text-stone-700">{row.size}</td>
                    {row.weeks.map((cell, index) =>
                      cell ? (
                        <td
                          key={index}
                          className={`num h-12 min-w-14 rounded-[4px] px-2 text-center leading-tight ${
                            RETENTION_SHADES[retentionShade(cell.percent ?? 0)]
                          }`}
                        >
                          <span className="block font-semibold">{formatPercent(cell.percent)}</span>
                          <span className="block text-[11px] opacity-80">
                            {cell.retained}/{cell.eligible}
                          </span>
                        </td>
                      ) : (
                        <td key={index} className="h-12 min-w-14 text-center text-stone-400">
                          —
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-stone-500" aria-label="Retention color scale">
            {RETENTION_LEGEND.map((label, index) => (
              <span key={label} className="inline-flex items-center gap-1.5">
                <span className={`h-3 w-5 rounded-[3px] ${RETENTION_SHADES[index].split(" ")[0]}`} aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </>
      )}
    </SectionCard>
  );
}
