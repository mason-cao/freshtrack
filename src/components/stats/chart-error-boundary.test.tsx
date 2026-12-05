// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChartErrorBoundary } from "./chart-error-boundary";

let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(console, "error").mockImplementation(() => {});
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function FailingChart(): never {
  throw new Error("Loading chunk failed");
}

describe("ChartErrorBoundary", () => {
  it("renders the chart when nothing fails", async () => {
    await act(async () => root.render(<ChartErrorBoundary><p>chart</p></ChartErrorBoundary>));
    expect(container.textContent).toBe("chart");
  });

  it("contains a failing chart and offers a reload", async () => {
    await act(async () =>
      root.render(
        <div>
          <h2>Cost Breakdown</h2>
          <ChartErrorBoundary>
            <FailingChart />
          </ChartErrorBoundary>
        </div>
      )
    );
    expect(container.querySelector("h2")?.textContent).toBe("Cost Breakdown");
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("This chart couldn't load.");
    expect(container.querySelector("button")?.textContent).toBe("Reload page");
  });
});
