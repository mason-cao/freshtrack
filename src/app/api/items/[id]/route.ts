import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categoryExists } from "@/db/items";
import { items } from "@/db/schema";
import { jsonError } from "@/lib/api-guards";
import { validatePatchItemPayload } from "@/lib/item-validation";
import { authorizeItemMutation, readItemBody } from "../_lib";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const access = await authorizeItemMutation(request, context);
  if (!access.ok) return access.response;
  const { userId, itemId } = access;

  const body = await readItemBody(request);
  if (!body.ok) return body.response;

  const validation = validatePatchItemPayload(body.body);
  if (!validation.ok) return jsonError(validation.error, 400);

  const { categoryId } = validation.data;
  if (categoryId != null && !(await categoryExists(categoryId))) {
    return jsonError("Category not found.", 400);
  }

  const [updated] = await db
    .update(items)
    .set({ ...validation.data, updatedAt: new Date().toISOString() })
    .where(and(eq(items.id, itemId), eq(items.userId, userId)))
    .returning();
  if (!updated) return jsonError("Item not found.", 404);

  return NextResponse.json(updated);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const access = await authorizeItemMutation(request, context);
  if (!access.ok) return access.response;
  const { userId, itemId } = access;

  const [deleted] = await db
    .delete(items)
    .where(and(eq(items.id, itemId), eq(items.userId, userId)))
    .returning({ id: items.id });
  if (!deleted) return jsonError("Item not found.", 404);

  return NextResponse.json({ success: true });
}
