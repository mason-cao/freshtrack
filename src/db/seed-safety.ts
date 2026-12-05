import { resolveDatabaseUrl } from "./config";

type SeedSafetyEnv = Partial<
  Pick<NodeJS.ProcessEnv, "ALLOW_DESTRUCTIVE_SEED" | "DATABASE_URL" | "NODE_ENV">
>;

const LOOPBACK_HOSTS = new Set(["localhost", "::1", "[::1]"]);

/** The host a connection string points at, or null if it cannot be read. */
function databaseHost(databaseUrl: string): string | null {
  try {
    const url = new URL(databaseUrl);
    // No host in the URL means a local socket or postgres's localhost default.
    return (url.hostname || url.searchParams.get("host") || "localhost").toLowerCase();
  } catch {
    return null;
  }
}

function isLocalHost(host: string): boolean {
  return LOOPBACK_HOSTS.has(host) || /^127(\.\d{1,3}){3}$/.test(host) || host.startsWith("/");
}

export function assertCanRunDestructiveSeed(
  env: SeedSafetyEnv = process.env
): void {
  if (env.NODE_ENV === "production") {
    throw new Error("Refusing to run destructive seed in production.");
  }

  if (env.ALLOW_DESTRUCTIVE_SEED !== "1") {
    throw new Error(
      "Set ALLOW_DESTRUCTIVE_SEED=1 to run the destructive dev seed."
    );
  }

  // NODE_ENV is usually unset in a shell, so it cannot stop a production
  // DATABASE_URL left over from running the production-safe seeds.
  const host = databaseHost(resolveDatabaseUrl(env));
  if (!host || !isLocalHost(host)) {
    throw new Error(
      `Refusing to run destructive seed against ${host ?? "an unreadable DATABASE_URL"}. ` +
        "It only runs against a database on this machine (localhost, 127.0.0.1, or ::1)."
    );
  }
}
