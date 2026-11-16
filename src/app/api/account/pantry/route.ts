import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { items } from "@/db/schema";
import { authorizeMutation } from "@/lib/api-guards";

// Clear pantry: delete every item the user has added, across all statuses. The
// waste_log is intentionally left intact so the savings/waste history (Stats)
// is preserved.
export async function DELETE(request: Request) {
  const access = await authorizeMutation(request);
  if (!access.ok) return access.response;

  await db.delete(items).where(eq(items.userId, access.userId));

  return NextResponse.json({ success: true });
}
