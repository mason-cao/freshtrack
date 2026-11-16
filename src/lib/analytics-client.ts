import {
  UTM_FIELDS,
  mapUtmFields,
  type AnalyticsEventName,
  type UtmField,
  type UtmValues,
} from "@/lib/analytics-events";

const VISITOR_ID_KEY = "freshtrack:analytics:visitor-id";
const ATTRIBUTION_KEY = "freshtrack:analytics:attribution";
const SIGNED_IN_EVENT_KEY = "freshtrack:analytics:signed-in-sent";

export const ANALYTICS_HEARTBEAT_INTERVAL_MS = 5 * 60 * 1_000;

let fallbackVisitorId: string | null = null;

export type AnalyticsAttribution = Partial<UtmValues>;

export function isAnalyticsTrackingPath(pathname: string): boolean {
  return pathname !== "/admin" && !pathname.startsWith("/admin/");
}

interface AnalyticsPayloadOptions {
  eventName: AnalyticsEventName;
  visitorId: string;
  path: string;
  referrer: string | null;
  attribution: AnalyticsAttribution;
}

function clean(value: string | null): string | null {
  const text = value?.trim() ?? "";
  return text || null;
}

function hasAttribution(attribution: AnalyticsAttribution): boolean {
  return (Object.keys(UTM_FIELDS) as UtmField[]).some((field) => attribution[field]);
}

function readStoredAttribution(): AnalyticsAttribution {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(ATTRIBUTION_KEY);
    return raw ? (JSON.parse(raw) as AnalyticsAttribution) : {};
  } catch {
    return {};
  }
}

function writeStoredAttribution(attribution: AnalyticsAttribution) {
  if (typeof window === "undefined" || !hasAttribution(attribution)) return;

  try {
    window.localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(attribution));
  } catch {
    // Analytics must never break product flows.
  }
}

export function extractUtmAttribution(params: URLSearchParams): UtmValues {
  return mapUtmFields((field) => clean(params.get(UTM_FIELDS[field])));
}

/** Campaign tags on the current URL win; stored ones fill the gaps. */
export function mergeAttribution(current: AnalyticsAttribution, stored: AnalyticsAttribution): UtmValues {
  return mapUtmFields((field) => current[field] ?? stored[field] ?? null);
}

export function buildAnalyticsPayload({
  eventName,
  visitorId,
  path,
  referrer,
  attribution,
}: AnalyticsPayloadOptions) {
  return { eventName, visitorId, path, referrer, ...mergeAttribution(attribution, {}) };
}

export function stripUrlDetails(value: string | null): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`;
  } catch {
    return null;
  }
}

function createVisitorId(): string {
  return typeof window !== "undefined" &&
    typeof window.crypto?.randomUUID === "function"
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getFallbackVisitorId(): string {
  fallbackVisitorId ??= createVisitorId();
  return fallbackVisitorId;
}

function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return getFallbackVisitorId();

  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing) return existing;

    const visitorId = createVisitorId();
    window.localStorage.setItem(VISITOR_ID_KEY, visitorId);
    return visitorId;
  } catch {
    return getFallbackVisitorId();
  }
}

function currentAttribution(): UtmValues {
  const current = extractUtmAttribution(new URLSearchParams(window.location.search));
  const merged = mergeAttribution(current, readStoredAttribution());
  if (hasAttribution(current)) {
    writeStoredAttribution(merged);
  }
  return merged;
}

export function trackAnalyticsEvent(eventName: AnalyticsEventName) {
  if (typeof window === "undefined" || typeof fetch !== "function") return;

  const payload = buildAnalyticsPayload({
    eventName,
    visitorId: getOrCreateVisitorId(),
    path: window.location.pathname,
    referrer: stripUrlDetails(document.referrer),
    attribution: currentAttribution(),
  });

  void fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => undefined);
}

export function trackPageView() {
  trackAnalyticsEvent("page_view");
}

/**
 * True the first time it is called in this browser after a sign-in, so the
 * signed_in event is recorded once per sign-in rather than on every page.
 */
export function claimSignedInEvent(): boolean {
  try {
    if (window.localStorage.getItem(SIGNED_IN_EVENT_KEY) === "true") return false;
    window.localStorage.setItem(SIGNED_IN_EVENT_KEY, "true");
    return true;
  } catch {
    return false;
  }
}

/** Called on sign-out so the next sign-in on this browser is recorded again. */
export function resetSignedInEvent() {
  try {
    window.localStorage.removeItem(SIGNED_IN_EVENT_KEY);
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}
