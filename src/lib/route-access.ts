const PUBLIC_PATHS = [
  "/login",
  "/privacy",
  "/terms",
  "/foods",
  "/unsubscribe",
  "/opengraph-image",
  "/twitter-image",
];

export function isPublicPath(pathname: string): boolean {
  if (pathname === "/") return true;
  if (pathname === "/api/analytics") return true;
  // Signed one-click unsubscribe links from reminder emails; the token is the credential.
  if (pathname === "/api/reminders/unsubscribe") return true;
  return (
    PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`)) ||
    pathname.startsWith("/api/auth/")
  );
}

const STATIC_PUBLIC_PATHS = ["/privacy", "/terms", "/foods"];

export function isStaticPublicPath(pathname: string): boolean {
  if (pathname === "/") return true;
  return STATIC_PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

/** Sign-in is the only page with a form action; every other post goes to an API route. */
export function acceptsPost(pathname: string): boolean {
  return pathname === "/login" || pathname.startsWith("/api/");
}
