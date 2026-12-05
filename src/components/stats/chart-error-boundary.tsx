"use client";

import { Component, type ReactNode } from "react";
import * as Sentry from "@sentry/nextjs";
import { RefreshCw } from "lucide-react";

interface ChartErrorBoundaryProps {
  children: ReactNode;
}

interface ChartErrorBoundaryState {
  failed: boolean;
}

/**
 * Keeps a chart that fails to load or render from taking the whole page with it.
 * The usual cause is the chart's code chunk going missing after a redeploy, which
 * only a page reload fixes, so the fallback offers that rather than a retry.
 */
export class ChartErrorBoundary extends Component<ChartErrorBoundaryProps, ChartErrorBoundaryState> {
  state: ChartErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ChartErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error("FreshTrack chart error", error);
    Sentry.captureException(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div
        role="alert"
        className="flex h-[300px] flex-col items-center justify-center gap-3 rounded-xl bg-warm-50/60 px-4 text-center xl:h-[420px] 2xl:h-[500px]"
      >
        <p className="text-sm text-stone-600">This chart couldn&apos;t load.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-warm-200 px-4 text-sm font-semibold text-stone-700 hover:bg-warm-50"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Reload page
        </button>
      </div>
    );
  }
}
