import { db } from "@/db";
import { categories, items, users, wasteLog } from "@/db/schema";
import { and, asc, count, desc, eq } from "drizzle-orm";
import { MAX_ITEMS_PER_USER, type ItemAction, type ItemInput } from "@/lib/item-validation";
import type { PantryItem } from "@/lib/pantry";

/** The user's active pantry, soonest to expire first. */
export async function listActiveItems(userId: string): Promise<PantryItem[]> {
  return db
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
    .where(and(eq(items.status, "active"), eq(items.userId, userId)))
    .orderBy(asc(items.expirationDate), asc(items.id));
}

export async function categoryExists(categoryId: number): Promise<boolean> {
  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);
  return Boolean(row);
}

/** The stored dates of one of the user's items, or null if they have no such item. */
export async function getItemDates(itemId: number, userId: string) {
  const [row] = await db
    .select({ purchaseDate: items.purchaseDate, expirationDate: items.expirationDate })
    .from(items)
    .where(and(eq(items.id, itemId), eq(items.userId, userId)))
    .limit(1);
  return row ?? null;
}

/**
 * Add an active item, or return null when the user already has
 * MAX_ITEMS_PER_USER. The user's row is locked first, so two adds sent at
 * once take turns and cannot both pass the count.
 */
export async function createItem(userId: string, data: ItemInput) {
  return db.transaction(async (tx) => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");

    const [row] = await tx
      .select({ value: count() })
      .from(items)
      .where(and(eq(items.userId, userId), eq(items.status, "active")));
    if (Number(row?.value ?? 0) >= MAX_ITEMS_PER_USER) return null;

    const [item] = await tx.insert(items).values({ ...data, userId, status: "active" }).returning();
    return item;
  });
}

export async function completeItem(
  itemId: number,
  userId: string,
  action: ItemAction
) {
  return db.transaction(async (tx) => {
    const [item] = await tx
      .update(items)
      .set({ status: action, updatedAt: new Date().toISOString() })
      .where(
        and(
          eq(items.id, itemId),
          eq(items.userId, userId),
          eq(items.status, "active")
        )
      )
      .returning({
        id: items.id,
        name: items.name,
        quantity: items.quantity,
        unit: items.unit,
        costEstimate: items.costEstimate,
      });

    if (!item) {
      const [existing] = await tx
        .select({ status: items.status })
        .from(items)
        .where(and(eq(items.id, itemId), eq(items.userId, userId)))
        .limit(1);

      if (!existing) {
        return { status: 404, body: { error: "Item not found." } };
      }

      return {
        status: 409,
        body: { error: `Item is already marked as ${existing.status}.` },
      };
    }

    await tx
      .insert(wasteLog)
      .values({
        userId,
        itemId: item.id,
        itemName: item.name,
        action,
        quantity: item.quantity,
        unit: item.unit,
        costEstimate: item.costEstimate,
      });

    return { status: 200, body: { success: true } };
  });
}

export async function restoreItem(itemId: number, userId: string) {
  return db.transaction(async (tx) => {
    const [item] = await tx
      .select()
      .from(items)
      .where(and(eq(items.id, itemId), eq(items.userId, userId)))
      .limit(1)
      .for("update");

    if (!item) {
      return { status: 404, body: { error: "Item not found." } };
    }

    if (item.status === "active") {
      return { status: 200, body: { success: true, restored: false } };
    }

    await tx
      .update(items)
      .set({ status: "active", updatedAt: new Date().toISOString() })
      .where(and(eq(items.id, itemId), eq(items.userId, userId)));

    const [latestLog] = await tx
      .select({ id: wasteLog.id })
      .from(wasteLog)
      .where(
        and(
          eq(wasteLog.userId, userId),
          eq(wasteLog.itemId, itemId),
          eq(wasteLog.action, item.status)
        )
      )
      .orderBy(desc(wasteLog.loggedAt), desc(wasteLog.id))
      .limit(1);

    if (latestLog) {
      await tx
        .delete(wasteLog)
        .where(and(eq(wasteLog.id, latestLog.id), eq(wasteLog.userId, userId)));
    }

    return { status: 200, body: { success: true, restored: true } };
  });
}
