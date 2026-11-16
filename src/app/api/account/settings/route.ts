import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { validateAccountSettingsPatch } from "@/lib/account-settings";
import { authorizeMutation, jsonError, readJsonBody } from "@/lib/api-guards";

const MAX_SETTINGS_BODY_BYTES = 1024;

// Update the reminder email toggle and/or the browser-reported time zone.
export async function PATCH(request: Request) {
  const access = await authorizeMutation(request);
  if (!access.ok) return access.response;

  const body = await readJsonBody(request, MAX_SETTINGS_BODY_BYTES);
  if (!body.ok) return body.response;

  const validation = validateAccountSettingsPatch(body.body);
  if (!validation.ok) return jsonError(validation.error, 400);

  const [updated] = await db
    .update(users)
    .set(validation.data)
    .where(eq(users.id, access.userId))
    .returning({
      reminderEmailsEnabled: users.reminderEmailsEnabled,
      timeZone: users.timeZone,
    });
  if (!updated) return jsonError("Account not found.", 404);

  return NextResponse.json(updated);
}
