"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { formatCurrency } from "@/lib/utils";
import type { MonthlyStats } from "@/lib/stats-summary";

const VARIANTS = {
  items: {
    caption: "Monthly consumed and wasted item counts.",
    consumedKey: "consumed",
    wastedKey: "wasted",
    consumedName: "Consumed",
    wastedName: "Wasted",
    format: (value: number) => String(value),
    formatTick: (value: number) => String(value),
  },
  value: {
    caption: "Monthly consumed and wasted value.",
    consumedKey: "consumedCost",
    wastedKey: "wastedCost",
    consumedName: "Consumed value",
    wastedName: "Wasted value",
    format: formatCurrency,
    formatTick: (value: number) => `$${value}`,
  },
} as const;

interface MonthlyBarChartProps {
  data: MonthlyStats[];
  /** Compare item counts, or their estimated dollar value. */
  variant: keyof typeof VARIANTS;
}

/** Consumed-versus-wasted bars per month, with the same numbers as text for screen readers. */
export function MonthlyBarChart({ data, variant }: MonthlyBarChartProps) {
  const { caption, consumedKey, wastedKey, consumedName, wastedName, format, formatTick } =
    VARIANTS[variant];

  return (
    <figure>
      <figcaption className="sr-only">
        {caption}
        <ul>
          {data.map((month) => (
            <li key={month.month}>
              {month.monthLabel}: {format(month[consumedKey])} consumed,{" "}
              {format(month[wastedKey])} wasted.
            </li>
          ))}
        </ul>
      </figcaption>
      <div aria-hidden="true" className="h-[300px] min-w-0 xl:h-[420px] 2xl:h-[500px]">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            barGap={8}
            barCategoryGap="24%"
          >
            <CartesianGrid vertical={false} stroke="#e6dcc4" />
            <XAxis dataKey="monthLabel" axisLine={false} fontSize={12} tickLine={false} stroke="#78716c" />
            <YAxis
              axisLine={false}
              fontSize={12}
              tickLine={false}
              tickFormatter={formatTick}
              stroke="#78716c"
            />
            <Tooltip
              cursor={{ fill: "#f3ead8" }}
              formatter={(value) => format(Number(value))}
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e6dcc4",
                boxShadow: "0 14px 40px rgba(120, 95, 50, 0.14)",
                background: "#fffdf7",
              }}
            />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
            <Bar dataKey={consumedKey} name={consumedName} fill="#527a52" radius={[8, 8, 2, 2]} />
            <Bar dataKey={wastedKey} name={wastedName} fill="#c2410c" radius={[8, 8, 2, 2]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
