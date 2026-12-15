/**
 * GET ?url=… → the Lottie JSON at that URL, for the splash preview. The browser can't always fetch it itself:
 * S3 and most CDNs send no CORS header for this dashboard's origin. Signed-in users only, http(s) only, public
 * hosts only, 5 MB like api-main's own limit, 10 s timeout.
 */
import type { NextRequest } from "next/server";
import { ApiError, errorResponse } from "@/lib/api-main";
import { requireSession } from "@/lib/require-session";

const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 10_000;
/** Loopback, private and link-local addresses: the preview has no reason to reach inside a network. */
const PRIVATE_HOST = /^(localhost|.*\.local|.*\.internal|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[?::1\]?$|\[?f[cd])/i;

function targetUrl(raw: string | null): URL {
    let url: URL;
    try {
        url = new URL(raw ?? "");
    } catch {
        throw new ApiError(400, "Give the file as a full https:// URL");
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new ApiError(400, "Only http(s) URLs can be previewed");
    if (PRIVATE_HOST.test(url.hostname)) throw new ApiError(400, "That host is not public");
    return url;
}

/** Reads the body, stopping as soon as it passes the limit. */
async function readCapped(res: Response): Promise<string> {
    if (Number(res.headers.get("content-length")) > MAX_BYTES) throw new ApiError(413, "The file is over 5 MB");
    const reader = res.body?.getReader();
    if (!reader) return "";
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_BYTES) {
            await reader.cancel();
            throw new ApiError(413, "The file is over 5 MB");
        }
        chunks.push(value);
    }
    return Buffer.concat(chunks).toString("utf8");
}

export async function GET(request: NextRequest) {
    try {
        await requireSession();
        const url = targetUrl(request.nextUrl.searchParams.get("url"));
        let res: Response;
        try {
            res = await fetch(url, { cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(TIMEOUT_MS) });
        } catch (e) {
            const reason = e instanceof Error ? ((e.cause as { code?: string })?.code ?? e.message) : String(e);
            throw new ApiError(502, `Could not download the file (${reason})`);
        }
        if (!res.ok) throw new ApiError(502, `The file URL answered ${res.status}`);
        const text = await readCapped(res);
        let json: unknown;
        try {
            json = JSON.parse(text);
        } catch {
            throw new ApiError(422, "That file is not JSON, so it is not a Lottie animation");
        }
        const lottie = json as { v?: unknown; layers?: unknown };
        if (typeof lottie !== "object" || lottie === null || !Array.isArray(lottie.layers)) {
            throw new ApiError(422, "That JSON is not a Lottie animation (it has no layers)");
        }
        return Response.json(json, { headers: { "Cache-Control": "private, max-age=300" } });
    } catch (e) {
        return errorResponse(e);
    }
}
