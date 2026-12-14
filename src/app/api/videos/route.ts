/** GET ?page&status → api-main GET /api/admin/agentic/videos */
import { connection } from "next/server";
import { apiMain, errorResponse } from "@/lib/api-main";
import { requireSession } from "@/lib/require-session";

export async function GET(request: Request) {
    await connection(); // per-user data: never prerendered at build time
    try {
        const { env, token } = await requireSession();
        const q = new URL(request.url).searchParams;
        const params = new URLSearchParams();
        for (const key of ["page", "limit", "status"]) if (q.get(key)) params.set(key, q.get(key)!);
        return Response.json(await apiMain(env, `/api/admin/agentic/videos?${params}`, { token }));
    } catch (e) {
        return errorResponse(e);
    }
}
