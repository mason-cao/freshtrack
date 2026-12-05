import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SearchFilterBar } from "./search-filter-bar";

const noop = vi.fn();

function renderBar(itemCount: number) {
  return renderToStaticMarkup(
    <SearchFilterBar
      search=""
      onSearchChange={noop}
      searchResetKey={0}
      filter="all"
      onFilterChange={noop}
      sort="expiry"
      onSortChange={noop}
      itemCount={itemCount}
      statusCounts={{ fresh: itemCount, warning: 0, urgent: 0, expired: 0 }}
    />
  );
}

describe("SearchFilterBar", () => {
  it("uses the singular for a single item", () => {
    expect(renderBar(1)).toContain(">1 item<");
  });

  it("uses the plural otherwise", () => {
    expect(renderBar(0)).toContain(">0 items<");
    expect(renderBar(4)).toContain(">4 items<");
  });
});
