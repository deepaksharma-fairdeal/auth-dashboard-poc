/**
 * POST { fileName, sizeBytes, title? } → api-main upload-url: creates the AgenticVideo (status uploading) and
 * returns the presigned PUT. The browser then PUTs the file straight to S3, so it never passes through this
 * server (Vercel caps a request body at 4.5 MB). Needs a CORS rule on the video bucket for this site's origin.
 */
import { apiMain, errorResponse } from "@/lib/api-main";
import { requireSession } from "@/lib/require-session";

export async function POST(request: Request) {
    try {
        const { env, token } = await requireSession();
        const { fileName, sizeBytes, title } = await request.json();
        const body = { fileName, sizeBytes, ...(typeof title === "string" && title.trim() ? { title: title.trim() } : {}) };
        return Response.json(await apiMain(env, "/api/admin/agentic/videos/upload-url", { method: "POST", token, body }));
    } catch (e) {
        return errorResponse(e);
    }
}
