import type { Session } from "next-auth";
import { DEV_BYPASS_USER_ID, isAuthDevBypassEnabled } from "./dev-bypass";

export function resolveCurrentUserId(session: Session | null): string {
  if (isAuthDevBypassEnabled()) return DEV_BYPASS_USER_ID;

  const userId = session?.user?.id;
  if (!userId) {
    throw new Error("Authentication required.");
  }

  return userId;
}

export async function getCurrentUserId(): Promise<string> {
  if (isAuthDevBypassEnabled()) return DEV_BYPASS_USER_ID;

  const { auth } = await import("@/auth");
  return resolveCurrentUserId(await auth());
}
