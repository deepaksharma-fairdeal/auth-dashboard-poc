/** GET → api-main GET /api/admin/agentic/videos/:id/detail (status, what was seen, a playable URL). */
import type { NextRequest } from "next/server";
import { apiMain, errorResponse } from "@/lib/api-main";
import { requireSession } from "@/lib/require-session";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/videos/[id]">) {
    try {
        const { env, token } = await requireSession();
        const { id } = await ctx.params;
        return Response.json(await apiMain(env, `/api/admin/agentic/videos/${encodeURIComponent(id)}/detail`, { token }));
    } catch (e) {
        return errorResponse(e);
    }
}
