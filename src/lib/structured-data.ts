/**
 * Several schema.org nodes as one JSON-LD object. A bare array is also valid,
 * but scripts that browsers inject read @context from the top level and throw
 * when it is missing.
 */
export function jsonLdGraph(nodes: { "@type": string; [property: string]: unknown }[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}

/** Escape characters that can terminate an inline script element. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
