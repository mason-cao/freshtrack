import NextAuth from "next-auth";
import type { NextAuthRequest } from "next-auth";
import { authConfig } from "@/auth.config";
import { isAuthDevBypassEnabled } from "@/lib/dev-bypass";
import { acceptsPost, isPublicPath, isStaticPublicPath } from "@/lib/route-access";
import { buildContentSecurityPolicy } from "@/lib/security-headers";
import type { NextFetchEvent, NextRequest } from "next/server";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

function generateNonce() {
  return crypto.randomUUID();
}

function nextResponseWithCsp(request: NextRequest, nonce: string, csp: string) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("content-security-policy", csp);
  requestHeaders.set("x-nonce", nonce);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

function responseWithCsp(response: NextResponse, csp: string) {
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

// The event parameter is unused, but declaring it selects Auth.js's proxy
// overload of auth() rather than its route-handler one.
const authenticatedProxy = auth((req: NextAuthRequest, _event: NextFetchEvent) => {
  const { pathname } = req.nextUrl;
  const nonce = generateNonce();
  const csp = buildContentSecurityPolicy({ nonce });

  if (!req.auth && !isAuthDevBypassEnabled()) {
    // API clients need a machine-readable 401; redirecting them to the login
    // page hands fetch() an HTML document it can't parse.
    if (pathname.startsWith("/api/")) {
      return responseWithCsp(
        NextResponse.json({ error: "Authentication required." }, { status: 401 }),
        csp
      );
    }
    const loginUrl = new URL("/login", req.url);
    return responseWithCsp(NextResponse.redirect(loginUrl), csp);
  }

  return nextResponseWithCsp(req, nonce, csp);
});

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  // Next treats any form post to a page as a server action and throws when it
  // can't parse the body, so bots posting to random URLs would show up as errors.
  if (request.method === "POST" && !acceptsPost(pathname)) {
    return new NextResponse(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  // Public routes do not need Auth.js middleware. Keeping them outside the
  // wrapper avoids session parsing and auth cookies on anonymous page views.
  if (isPublicPath(pathname)) {
    if (isStaticPublicPath(pathname)) {
      const csp = buildContentSecurityPolicy({ allowInlineScripts: true });
      const response = NextResponse.next();
      response.headers.set("Content-Security-Policy", csp);
      return response;
    }

    const nonce = generateNonce();
    const csp = buildContentSecurityPolicy({ nonce });
    return nextResponseWithCsp(request, nonce, csp);
  }

  return authenticatedProxy(request, event);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)",
    // The pattern above skips any path containing a dot (static files), which
    // would also let dotted API paths (e.g. /api/products/12.34) bypass auth.
    // Match all of /api explicitly so every API request is authenticated.
    "/api/:path*",
    // Posts that Next would run as server actions, on dotted paths too.
    {
      source: "/:path*",
      has: [{ type: "header", key: "content-type", value: "multipart/form-data.*" }],
    },
    { source: "/:path*", has: [{ type: "header", key: "next-action" }] },
  ],
};
