import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categoryExists, hasReachedItemLimit } from "@/db/items";
import { categories, items } from "@/db/schema";
import { authorizeMutation, jsonError } from "@/lib/api-guards";
import { isItemStatus, validateCreateItemPayload } from "@/lib/item-validation";
import type { PantryItem } from "@/lib/pantry";
import { getCurrentUserId } from "@/lib/session";
import { readItemBody } from "./_lib";

export async function GET(request: NextRequest) {
  const userId = await getCurrentUserId();
  const status = request.nextUrl.searchParams.get("status") || "active";
  if (!isItemStatus(status)) {
    return jsonError("Status must be active, consumed, or wasted.", 400);
  }

  const result = await db
    .select({
      id: items.id,
      name: items.name,
      categoryId: items.categoryId,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      quantity: items.quantity,
      unit: items.unit,
      purchaseDate: items.purchaseDate,
      expirationDate: items.expirationDate,
      status: items.status,
      costEstimate: items.costEstimate,
      notes: items.notes,
      createdAt: items.createdAt,
    })
    .from(items)
    .leftJoin(categories, eq(items.categoryId, categories.id))
    .where(and(eq(items.status, status), eq(items.userId, userId)))
    .orderBy(asc(items.expirationDate), asc(items.id));

  return NextResponse.json(result satisfies PantryItem[]);
}

export async function POST(request: NextRequest) {
  const access = await authorizeMutation(request);
  if (!access.ok) return access.response;
  const { userId } = access;

  const body = await readItemBody(request);
  if (!body.ok) return body.response;

  const validation = validateCreateItemPayload(body.body);
  if (!validation.ok) return jsonError(validation.error, 400);

  if (await hasReachedItemLimit(userId)) {
    return jsonError("Item limit reached. Delete old items before adding more.", 409);
  }
  if (validation.data.categoryId !== null && !(await categoryExists(validation.data.categoryId))) {
    return jsonError("Category not found.", 400);
  }

  const [newItem] = await db
    .insert(items)
    .values({ ...validation.data, userId, status: "active" })
    .returning();

  return NextResponse.json(newItem, { status: 201 });
}
