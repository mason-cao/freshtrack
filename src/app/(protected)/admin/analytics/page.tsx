import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Activity, Eye, ShieldCheck, UserCheck, Users, type LucideIcon } from "lucide-react";
import { auth } from "@/auth";
import { AnalyticsRefreshButton } from "@/components/admin/analytics-refresh-button";
import { formatDateTime, formatNumber } from "@/components/admin/format";
import { GrowthSections } from "@/components/admin/growth-sections";
import { DailyActivity, RegisteredAccounts, TopPages } from "@/components/admin/traffic-sections";
import { getAdminAnalyticsSnapshot } from "@/db/admin-analytics";
import { getGrowthSnapshot } from "@/db/growth-analytics";
import {
  isAnalyticsAdminDevBypassEnabled,
  isAnalyticsAdminEmail,
} from "@/lib/admin-analytics";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Site analytics",
};

interface MetricProps {
  label: string;
  value: number;
  detail: string;
  icon: LucideIcon;
}

function Metric({ label, value, detail, icon: Icon }: MetricProps) {
  return (
    <div className="bg-warm-white p-5 sm:p-6">
      <dt className="flex items-center gap-2 text-sm font-medium text-stone-500">
        <Icon className="h-4 w-4 text-sage-600" aria-hidden="true" />
        {label}
      </dt>
      <dd className="num mt-3 text-3xl font-semibold tracking-tight text-stone-900">
        {formatNumber(value)}
      </dd>
      <p className="mt-1 text-xs leading-5 text-stone-500">{detail}</p>
    </div>
  );
}

export default async function AdminAnalyticsPage() {
  const devBypassEnabled = isAnalyticsAdminDevBypassEnabled();
  const session = devBypassEnabled ? null : await auth();
  if (!devBypassEnabled && !isAnalyticsAdminEmail(session?.user?.email)) {
    notFound();
  }

  const now = new Date();
  const [snapshot, growth] = await Promise.all([
    getAdminAnalyticsSnapshot(now),
    getGrowthSnapshot(now),
  ]);

  return (
    <div className="space-y-6 xl:space-y-8">
      <header className="flex flex-col gap-4 border-b border-warm-100 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-sage-700">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <p className="eyebrow">Private admin view</p>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
            Site analytics
          </h1>
          <p className="mt-2 max-w-[65ch] text-sm leading-6 text-stone-500">
            Who is here, whether new people stick around, and where they come
            from.
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <p className="text-xs text-stone-500">
            Updated {formatDateTime(snapshot.generatedAt)}
          </p>
          <AnalyticsRefreshButton />
        </div>
      </header>

      <dl className="grid gap-px overflow-hidden rounded-2xl border border-warm-100 bg-warm-100 shadow-warm-sm sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Active visitors"
          value={snapshot.activeVisitors}
          detail={`Seen in the last ${snapshot.activeWindowMinutes} minutes`}
          icon={Activity}
        />
        <Metric
          label="Active members"
          value={snapshot.activeMembers}
          detail="Signed-in users in the active window"
          icon={UserCheck}
        />
        <Metric
          label="Registered users"
          value={snapshot.totalUsers}
          detail={`${formatNumber(snapshot.newUsersLast30Days)} joined in 30 days`}
          icon={Users}
        />
        <Metric
          label="Page views, 30 days"
          value={snapshot.pageViewsLast30Days}
          detail={`${formatNumber(snapshot.uniqueVisitorsLast30Days)} unique visitors`}
          icon={Eye}
        />
      </dl>

      <GrowthSections growth={growth} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.75fr)]">
        <DailyActivity snapshot={snapshot} />
        <TopPages pages={snapshot.topPages} />
      </div>

      <RegisteredAccounts snapshot={snapshot} />
    </div>
  );
}
