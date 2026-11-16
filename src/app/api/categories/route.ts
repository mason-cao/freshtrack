import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import type { PantryCategory } from "@/lib/pantry";

export async function GET() {
  const result = await db.select().from(categories).orderBy(asc(categories.id));
  return NextResponse.json(result satisfies PantryCategory[]);
}
