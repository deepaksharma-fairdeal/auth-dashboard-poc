/**
 * POST ?fileName&title, body = the video file.
 *   1. api-main upload-url: creates the AgenticVideo (status uploading) and signs a PUT to raw/<videoId>.<ext>
 *   2. PUT the file to that URL from here. The browser can't: the video bucket has no CORS rule.
 * S3 then starts the frame-extractor Lambda by itself; the detail page follows the status.
 */
import { apiMain, ApiError, errorResponse } from "@/lib/api-main";
import { requireSession } from "@/lib/require-session";

const MAX_BYTES = 300 * 1024 * 1024; // the upload API's and the Lambda's limit
const PUT_TIMEOUT_MS = 10 * 60_000;

type UploadUrl = { videoId: string; bucket: string; key: string; upload: { url: string; method: string; headers: Record<string, string> } };

export async function POST(request: Request) {
    try {
        const { env, token } = await requireSession();
        const q = new URL(request.url).searchParams;
        const fileName = q.get("fileName") ?? "";
        const title = q.get("title")?.trim();
        const file = Buffer.from(await request.arrayBuffer());
        if (!file.length) throw new ApiError(400, "No file in the request");
        if (file.length > MAX_BYTES) throw new ApiError(413, "The file is over 300 MB");

        const created = await apiMain<UploadUrl>(env, "/api/admin/agentic/videos/upload-url", {
            method: "POST",
            token,
            body: { fileName, sizeBytes: file.length, ...(title ? { title } : {}) },
        });

        let put: Response;
        try {
            put = await fetch(created.upload.url, { method: "PUT", headers: created.upload.headers, body: file, signal: AbortSignal.timeout(PUT_TIMEOUT_MS) });
        } catch (e) {
            throw new ApiError(502, `Upload to S3 failed (${e instanceof Error ? e.message : e}); video ${created.videoId} stays "uploading"`);
        }
        if (!put.ok) {
            const code = (await put.text()).match(/<Code>([^<]+)<\/Code>/)?.[1] ?? put.statusText;
            throw new ApiError(502, `S3 refused the upload: ${put.status} ${code}; video ${created.videoId} stays "uploading"`);
        }
        return Response.json({ videoId: created.videoId, key: created.key, bucket: created.bucket });
    } catch (e) {
        return errorResponse(e);
    }
}
