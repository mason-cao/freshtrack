import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { jsonLdBlocks } from "@/lib/structured-data.fixture";

import LandingPage, { metadata } from "./page";

describe("landing page metadata", () => {
  it("opts out of the root title template because the title leads with the brand", () => {
    expect(metadata.title).toEqual({
      absolute: "FreshTrack: pantry, fridge and freezer tracker",
    });
  });
});

describe("landing page structured data", () => {
  it("gives every block its own @context", () => {
    const blocks = jsonLdBlocks(renderToStaticMarkup(LandingPage()));

    expect(blocks.map((block) => block["@context"])).toEqual(["https://schema.org", "https://schema.org"]);
  });
});
