import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { items, wasteLog } from "@/db/schema";
import { authorizeMutation } from "@/lib/api-guards";

// Erase account history: delete the user's activity log plus their consumed and
// wasted item records. Active pantry items are left untouched. waste_log has no
// FK to items, so the two deletes are independent.
export async function DELETE(request: Request) {
  const access = await authorizeMutation(request);
  if (!access.ok) return access.response;
  const { userId } = access;

  await db.transaction(async (tx) => {
    await tx.delete(wasteLog).where(eq(wasteLog.userId, userId));
    await tx
      .delete(items)
      .where(and(eq(items.userId, userId), inArray(items.status, ["consumed", "wasted"])));
  });

  return NextResponse.json({ success: true });
}
