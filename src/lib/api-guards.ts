import { NextResponse } from "next/server";
import { checkMutationRateLimit } from "./rate-limits";
import { readLimitedJsonBody } from "./request-body";
import { isSameOriginRequest } from "./request-security";
import { getCurrentUserId } from "./session";

type Rejected = { ok: false; response: NextResponse };

export function jsonError(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error }, { status, headers });
}

/**
 * The checks every state-changing route shares: the request must come from
 * this site, from a signed-in user, within that user's write rate limit.
 */
export async function authorizeMutation(
  request: Request
): Promise<{ ok: true; userId: string } | Rejected> {
  if (!isSameOriginRequest(request, { requireOriginHeader: true })) {
    return { ok: false, response: jsonError("Cross-origin request blocked.", 403) };
  }

  const userId = await getCurrentUserId();
  const limit = checkMutationRateLimit(userId);
  if (!limit.ok) {
    return {
      ok: false,
      response: jsonError(`Too many changes. Try again in ${limit.retryAfterSeconds} seconds.`, 429, {
        "Retry-After": String(limit.retryAfterSeconds),
      }),
    };
  }

  return { ok: true, userId };
}

/** Parse a JSON request body of at most `maxBytes`, or build the response that rejects it. */
export async function readJsonBody(
  request: Request,
  maxBytes: number
): Promise<{ ok: true; body: unknown } | Rejected> {
  const result = await readLimitedJsonBody(request, maxBytes, { requireJsonContentType: true });
  return result.ok ? result : { ok: false, response: jsonError(result.error, result.status) };
}
