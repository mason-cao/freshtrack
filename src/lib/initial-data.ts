import * as Sentry from "@sentry/nextjs";
import { unstable_rethrow } from "next/navigation";

/**
 * A page's first data, loaded on the server while it renders, so the browser
 * doesn't have to ask for it once the page arrives. The result goes through
 * JSON, so the page sees exactly what the matching API route would send.
 *
 * On failure the error is reported and the page gets undefined: it then loads
 * the data in the browser as before, where a failure shows a retry button.
 */
export async function loadInitialData<T>(load: () => Promise<T>): Promise<T | undefined> {
  try {
    return JSON.parse(JSON.stringify(await load())) as T;
  } catch (error) {
    // Redirects and Next's other control-flow errors must reach Next.
    unstable_rethrow(error);
    Sentry.captureException(error);
    return undefined;
  }
}
