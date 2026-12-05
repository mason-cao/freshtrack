import type { RateLimitResult } from "@/lib/rate-limit";
import { checkAnalyticsEventRateLimit, checkAnalyticsTotalRateLimit } from "@/lib/rate-limits";
import { auth } from "@/auth";
import { db } from "@/db";
import { analyticsEvents } from "@/db/schema";
import { validateAnalyticsEventPayload } from "@/lib/analytics-events";
import { isSameOriginRequest } from "@/lib/request-security";
import { readLimitedJsonBody } from "@/lib/request-body";
import { NextResponse } from "next/server";
import { lt } from "drizzle-orm";

const MAX_ANALYTICS_BODY_BYTES = 4 * 1024;
const MAX_USER_AGENT_LENGTH = 500;
const ANALYTICS_RETENTION_MS = 365 * 24 * 60 * 60 * 1_000;
const ANALYTICS_CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1_000;

const globalForAnalyticsCleanup = globalThis as unknown as {
  freshtrackLastAnalyticsCleanupAt?: number;
};

async function pruneExpiredAnalyticsEvents(now = Date.now()) {
  const lastCleanup = globalForAnalyticsCleanup.freshtrackLastAnalyticsCleanupAt ?? 0;
  if (now - lastCleanup < ANALYTICS_CLEANUP_INTERVAL_MS) return;

  globalForAnalyticsCleanup.freshtrackLastAnalyticsCleanupAt = now;
  try {
    const cutoff = new Date(now - ANALYTICS_RETENTION_MS).toISOString();
    await db.delete(analyticsEvents).where(lt(analyticsEvents.createdAt, cutoff));
  } catch {
    // Retention cleanup is best-effort; the next day's run tries again.
  }
}

function normalizedHeader(value: string | null, maxLength: number): string | null {
  const text = value?.trim() ?? "";
  return text ? text.slice(0, maxLength) : null;
}

// Railway's edge sets X-Real-IP itself, replacing any copy the client sends.
// Without it, use the last X-Forwarded-For entry: the one the proxy nearest
// this server added. Earlier entries are whatever the client chose to send.
function clientAddress(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  return forwarded?.at(-1) ?? "unknown";
}

function checkAnalyticsRateLimits(request: Request, visitorId: string): RateLimitResult {
  for (const key of [`visitor:${visitorId}`, `client:${clientAddress(request)}`]) {
    const result = checkAnalyticsEventRateLimit(key);
    if (!result.ok) return result;
  }
  return checkAnalyticsTotalRateLimit("all");
}

async function getOptionalUserId(): Promise<string | null> {
  try {
    const session = await auth();
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request, { requireOriginHeader: true })) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const bodyResult = await readLimitedJsonBody(
    request,
    MAX_ANALYTICS_BODY_BYTES,
    { requireJsonContentType: true }
  );
  if (!bodyResult.ok) {
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const validation = validateAnalyticsEventPayload(bodyResult.body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const rateLimit = checkAnalyticsRateLimits(request, validation.data.visitorId);
  if (!rateLimit.ok) {
    return NextResponse.json(
      { error: "Too many analytics events." },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  await db.insert(analyticsEvents).values({
    ...validation.data,
    userId: await getOptionalUserId(),
    userAgent: normalizedHeader(request.headers.get("user-agent"), MAX_USER_AGENT_LENGTH),
  });
  void pruneExpiredAnalyticsEvents();

  return new Response(null, { status: 204 });
}
