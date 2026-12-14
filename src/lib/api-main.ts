/**
 * Calls to api-main from route handlers. api-main answers { status: "SUCCESS", data } or { error, errorCode };
 * this returns `data` or throws ApiError with api-main's own message and HTTP status, so the page shows the
 * real reason ("Session is expired.", "Video upload is not set up: ...").
 */
import "server-only";
import type { EnvName } from "./envs";

const BASES: Record<EnvName, string> = {
    local: process.env.API_MAIN_LOCAL || "http://localhost:3888",
    uat: process.env.API_MAIN_UAT || "https://uat.nodeapi.fairdeal.market",
};
const TIMEOUT_MS = 60_000;

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
        public readonly code?: string,
    ) {
        super(message);
    }
}

export const baseUrl = (env: EnvName): string => BASES[env];

type Options = { method?: string; token?: string | null; body?: unknown; forwardedFor?: string | null };

export async function apiMain<T>(env: EnvName, path: string, opts: Options = {}): Promise<T> {
    // The same app headers DMS sends on every call, signed in or not.
    const headers: Record<string, string> = { app_name: "admin-web", app_version: "0.0.1" };
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
    // api-main rate-limits login per caller IP; pass the browser's, not this server's.
    if (opts.forwardedFor) headers["x-forwarded-for"] = opts.forwardedFor;

    let res: Response;
    try {
        res = await fetch(`${BASES[env]}${path}`, {
            method: opts.method ?? "GET",
            headers,
            body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
            cache: "no-store",
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    } catch (e) {
        const reason = e instanceof Error ? ((e.cause as { code?: string })?.code ?? e.message) : String(e);
        throw new ApiError(502, `${env.toUpperCase()} api-main is not reachable at ${BASES[env]} (${reason})`);
    }

    const text = await res.text();
    let json: { status?: string; data?: T; error?: string; message?: string; errorCode?: string };
    try {
        json = JSON.parse(text);
    } catch {
        throw new ApiError(res.ok ? 502 : res.status, `api-main answered ${res.status} with a non-JSON body: ${text.slice(0, 120)}`);
    }
    if (!res.ok || json.error || json.status === "FAILURE") {
        throw new ApiError(res.ok ? 502 : res.status, json.error || json.message || `api-main answered ${res.status}`, json.errorCode);
    }
    return json.data as T;
}

/** A route handler's error → JSON with the right status. A session error also tells the page to sign in again. */
export function errorResponse(e: unknown): Response {
    if (e instanceof ApiError) {
        const relogin = e.status === 401 || e.code === "SESSION_EXPIRED";
        return Response.json({ error: e.message, relogin }, { status: e.status });
    }
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : "Unexpected error" }, { status: 500 });
}
