/** GET → how many videos there are in all and per status (api-main's list `total`, one page of 1 each). */
import { connection } from "next/server";
import { apiMain, errorResponse } from "@/lib/api-main";
import { requireSession } from "@/lib/require-session";

const STATUSES = ["uploading", "processing", "tagging", "ready", "failed"] as const;

export async function GET() {
    await connection(); // per-user data: never prerendered at build time
    try {
        const { env, token } = await requireSession();
        const count = async (status?: string) =>
            (await apiMain<{ total: number }>(env, `/api/admin/agentic/videos?limit=1${status ? `&status=${status}` : ""}`, { token })).total;
        const [all, ...per] = await Promise.all([count(), ...STATUSES.map(s => count(s))]);
        return Response.json({ all, ...Object.fromEntries(STATUSES.map((s, i) => [s, per[i]])) });
    } catch (e) {
        return errorResponse(e);
    }
}
