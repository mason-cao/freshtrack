"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  ANALYTICS_HEARTBEAT_INTERVAL_MS,
  claimSignedInEvent,
  isAnalyticsTrackingPath,
  trackAnalyticsEvent,
  trackPageView,
} from "@/lib/analytics-client";

// Returning to the tab pings at most this often, however much the user switches.
const MIN_PING_GAP_MS = 60 * 1_000;

export function AnalyticsTracker({ isPublicPage }: { isPublicPage: boolean }) {
  const pathname = usePathname();
  const shouldTrackPath = isAnalyticsTrackingPath(pathname);
  const lastActivityAt = useRef(0);

  useEffect(() => {
    if (!shouldTrackPath) return;
    trackPageView();
    lastActivityAt.current = Date.now();
  }, [pathname, shouldTrackPath]);

  // A page view already counts as activity, so pings only cover time spent on
  // one page: every few minutes while it is visible, and on return to the tab.
  useEffect(() => {
    if (!shouldTrackPath) return;

    function sendHeartbeat() {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastActivityAt.current < MIN_PING_GAP_MS) return;
      lastActivityAt.current = Date.now();
      trackAnalyticsEvent("active_ping");
    }

    const interval = window.setInterval(sendHeartbeat, ANALYTICS_HEARTBEAT_INTERVAL_MS);
    document.addEventListener("visibilitychange", sendHeartbeat);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", sendHeartbeat);
    };
  }, [shouldTrackPath]);

  useEffect(() => {
    if (isPublicPage || !shouldTrackPath) return;
    if (claimSignedInEvent()) trackAnalyticsEvent("signed_in");
  }, [isPublicPage, shouldTrackPath]);

  useEffect(() => {
    if (!shouldTrackPath) return;

    function handleClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const signInTarget = target.closest(
        "[data-analytics-event='sign_in_clicked'], a[href='/login'], a[href^='/login?']"
      );
      if (signInTarget) {
        trackAnalyticsEvent("sign_in_clicked");
      }
    }

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [shouldTrackPath]);

  return null;
}
