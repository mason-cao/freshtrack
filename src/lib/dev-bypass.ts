// Development-only escape hatch: with AUTH_DEV_BYPASS=1 under `next dev`,
// every request acts as the seeded dev user, so the UI can be previewed
// without Google OAuth credentials. Never honored outside development.
export const DEV_BYPASS_USER_ID = "dev-user-local";

type BypassEnv = Partial<Record<"NODE_ENV" | "AUTH_DEV_BYPASS", string>>;

export function isAuthDevBypassEnabled(env: BypassEnv = process.env): boolean {
  return env.NODE_ENV === "development" && env.AUTH_DEV_BYPASS === "1";
}
