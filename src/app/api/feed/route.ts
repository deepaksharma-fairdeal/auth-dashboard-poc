/** GET ?storeId&id → that video's entry in the app feed for the store (the products it sells, with price). */
import { connection } from "next/server";
import { apiMain, errorResponse } from "@/lib/api-main";
import { requireSession } from "@/lib/require-session";

type Feed = { videos: { id: string }[] };

export async function GET(request: Request) {
    await connection(); // per-user data: never prerendered at build time
    try {
        const { env } = await requireSession();
        const q = new URL(request.url).searchParams;
        const storeId = q.get("storeId") ?? "";
        const feed = await apiMain<Feed>(env, `/api/app/agentic/videos/feed?storeId=${encodeURIComponent(storeId)}`);
        return Response.json({ video: feed.videos.find(v => v.id === q.get("id")) ?? null });
    } catch (e) {
        return errorResponse(e);
    }
}
