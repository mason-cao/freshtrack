import { NextResponse } from "next/server";
import { authorizeMutation, jsonError, readJsonBody } from "@/lib/api-guards";
import { parseItemId } from "@/lib/item-validation";

const MAX_ITEM_REQUEST_BODY_BYTES = 8 * 1024;

interface ItemRouteContext {
  params: Promise<{ id: string }>;
}

export function readItemBody(request: Request) {
  return readJsonBody(request, MAX_ITEM_REQUEST_BODY_BYTES);
}

/** authorizeMutation, plus a well-formed item id from the route. */
export async function authorizeItemMutation(request: Request, { params }: ItemRouteContext) {
  const access = await authorizeMutation(request);
  if (!access.ok) return access;

  const itemId = parseItemId((await params).id);
  if (itemId === null) return { ok: false as const, response: jsonError("Invalid item id.", 400) };

  return { ok: true as const, userId: access.userId, itemId };
}

export function itemActionHandler(
  action: (itemId: number, userId: string) => Promise<{ status: number; body: object }>
) {
  return async (request: Request, context: ItemRouteContext) => {
    const access = await authorizeItemMutation(request, context);
    if (!access.ok) return access.response;
    const result = await action(access.itemId, access.userId);
    return NextResponse.json(result.body, { status: result.status });
  };
}
