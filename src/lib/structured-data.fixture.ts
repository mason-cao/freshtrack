interface JsonLdBlock {
  "@context"?: string;
  "@graph"?: { "@type": string }[];
}

/** The parsed JSON-LD scripts in a page's HTML, for tests. */
export function jsonLdBlocks(html: string): JsonLdBlock[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    ([, json]) => JSON.parse(json) as JsonLdBlock
  );
}
