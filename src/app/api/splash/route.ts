/** POST the splash form → api-main POST /api/admin/agentic/splash (it validates every field). */
import { apiMain, errorResponse } from "@/lib/api-main";
import { requireSession } from "@/lib/require-session";

export async function POST(request: Request) {
    try {
        const { env, token } = await requireSession();
        return Response.json(await apiMain(env, "/api/admin/agentic/splash", { method: "POST", token, body: await request.json() }));
    } catch (e) {
        return errorResponse(e);
    }
}
