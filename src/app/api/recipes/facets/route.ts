import { NextResponse } from "next/server";
import { getRecipeFacets } from "@/db/recipes";
import { getCurrentUserId } from "@/lib/session";

export async function GET() {
  return NextResponse.json(await getRecipeFacets(await getCurrentUserId()));
}
