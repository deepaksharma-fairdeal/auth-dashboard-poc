/**
 * Sends a visitor with no DMS token for the selected environment to /login. Only an optimistic check on the
 * cookie: every route handler checks again and api-main decides whether the token is still valid.
 * API routes are left out so upload bodies aren't buffered by the proxy (10 MB limit).
 */
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_ENV, isEnvName } from "./lib/envs";

export function proxy(request: NextRequest) {
    const envCookie = request.cookies.get("aa_env")?.value;
    const env = isEnvName(envCookie) ? envCookie : DEFAULT_ENV;
    if (request.cookies.get(`aa_token_${env}`)) return NextResponse.next();
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
}

export const config = {
    matcher: ["/((?!api|login|_next/static|_next/image|favicon.ico).*)"],
};
