"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False while the server renders and while the browser hydrates that HTML,
 * true from then on (and straight away after a client-side navigation).
 * Pages wait for it before drawing anything that depends on today's date,
 * which the server's clock and time zone can't be trusted to match.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
