import { describe, expect, it } from "vitest";
import { jsonLdGraph, serializeJsonLd } from "./structured-data";

describe("serializeJsonLd", () => {
  it("prevents values from closing the JSON-LD script element", () => {
    const result = serializeJsonLd({ value: "</script><script>alert(1)</script>" });

    expect(result).not.toContain("<");
    expect(result).toContain("\\u003c/script>");
  });
});

describe("jsonLdGraph", () => {
  it("puts @context on one top-level object, where scripts that read it expect it", () => {
    const nodes = [{ "@type": "Organization" }, { "@type": "WebSite" }];

    expect(jsonLdGraph(nodes)).toEqual({ "@context": "https://schema.org", "@graph": nodes });
  });
});
