import { NextRequest, NextResponse } from "next/server";
import { categoryExists, createItem, listActiveItems } from "@/db/items";
import { authorizeMutation, jsonError } from "@/lib/api-guards";
import { validateCreateItemPayload } from "@/lib/item-validation";
import { getCurrentUserId } from "@/lib/session";
import { readItemBody } from "./_lib";

/** The user's active pantry, soonest to expire first. */
export async function GET() {
  return NextResponse.json(await listActiveItems(await getCurrentUserId()));
}

export async function POST(request: NextRequest) {
  const access = await authorizeMutation(request);
  if (!access.ok) return access.response;
  const { userId } = access;

  const body = await readItemBody(request);
  if (!body.ok) return body.response;

  const validation = validateCreateItemPayload(body.body);
  if (!validation.ok) return jsonError(validation.error, 400);

  if (validation.data.categoryId !== null && !(await categoryExists(validation.data.categoryId))) {
    return jsonError("Category not found.", 400);
  }

  const newItem = await createItem(userId, validation.data);
  if (!newItem) {
    return jsonError("Item limit reached. Delete old items before adding more.", 409);
  }

  return NextResponse.json(newItem, { status: 201 });
}
