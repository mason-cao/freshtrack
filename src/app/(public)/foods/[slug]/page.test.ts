import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { jsonLdBlocks } from "@/lib/structured-data.fixture";

import FoodPage, { buildFoodMetadataTitle } from "./page";

describe("buildFoodMetadataTitle", () => {
  it("leaves brand suffixing to the root metadata template", () => {
    expect(
      buildFoodMetadataTitle({
        h1: "How long does avocado last?",
      })
    ).toBe("How long does avocado last?");
  });
});

describe("food guide structured data", () => {
  it("describes the breadcrumb, how-to, and FAQ under one @context", async () => {
    const page = await FoodPage({ params: Promise.resolve({ slug: "bread" }) });
    const [block, ...others] = jsonLdBlocks(renderToStaticMarkup(page));

    expect(others).toEqual([]);
    expect(block["@context"]).toBe("https://schema.org");
    expect(block["@graph"]?.map((node) => node["@type"])).toEqual(["BreadcrumbList", "HowTo", "FAQPage"]);
  });
});
