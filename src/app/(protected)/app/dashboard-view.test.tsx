// @vitest-environment jsdom
import { act } from "react";
import { renderToString } from "react-dom/server";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DashboardData } from "@/db/page-data";
import { addDaysToDateInput } from "@/lib/dates";
import { buildStatsSummary } from "@/lib/stats-summary";
import { DashboardView } from "./dashboard-view";

vi.mock("@/lib/analytics-client", () => ({ trackAnalyticsEvent: vi.fn() }));

const item = (id: number, name: string, daysLeft: number) => ({
  id,
  name,
  categoryId: null,
  categoryName: null,
  categoryIcon: null,
  quantity: 1,
  unit: "count",
  purchaseDate: addDaysToDateInput(-2),
  expirationDate: addDaysToDateInput(daysLeft),
  status: "active",
  costEstimate: null,
  notes: null,
  createdAt: "2026-12-01 10:00:00",
});

const initialData: DashboardData = {
  items: [item(1, "Spinach", 1), item(2, "Rice", 30)],
  stats: buildStatsSummary([]),
  recipe: null,
};

let container: HTMLDivElement;
let root: Root | undefined;
const fetchMock = vi.fn<typeof fetch>(async () => Response.json([]));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => Response.json([]));
  container = document.createElement("div");
  document.body.append(container);
});
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  root = undefined;
  container.remove();
  vi.unstubAllGlobals();
});

describe("DashboardView with server data", () => {
  it("serves a skeleton, then shows the server's data once hydrated, without refetching", async () => {
    const html = renderToString(<DashboardView initialData={initialData} />);
    // Nothing date-dependent is drawn by the server.
    expect(html).not.toContain("Spinach");
    expect(html).not.toContain("Tracking");

    container.innerHTML = html;
    const onRecoverableError = vi.fn();
    await act(async () => {
      root = hydrateRoot(container, <DashboardView initialData={initialData} />, { onRecoverableError });
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Tracking 2 items in your pantry");
    expect(container.textContent).toContain("Spinach");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("draws the data straight away after a client-side navigation", async () => {
    root = createRoot(container);
    await act(async () => root!.render(<DashboardView initialData={initialData} />));
    expect(container.textContent).toContain("Tracking 2 items in your pantry");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("loads in the browser when the server had no data", async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/items")) return Response.json(initialData.items);
      if (url.startsWith("/api/stats")) return Response.json(initialData.stats);
      return Response.json([]);
    });
    root = createRoot(container);
    await act(async () => root!.render(<DashboardView />));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(container.textContent).toContain("Tracking 2 items in your pantry");
  });
});
