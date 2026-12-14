/** GET → what the app gets today on each platform (api-main's public campaigns endpoint). */
import { connection } from "next/server";
import { apiMain, errorResponse } from "@/lib/api-main";
import { requireSession } from "@/lib/require-session";

type Campaigns = { campaigns: unknown[] };

export async function GET() {
    await connection(); // per-user data: never prerendered at build time
    try {
        const { env } = await requireSession();
        const [android, ios] = await Promise.all(
            (["android", "ios"] as const).map(p => apiMain<Campaigns>(env, `/api/app/agentic/splash/campaigns?platform=${p}`)),
        );
        return Response.json({ android: android.campaigns, ios: ios.campaigns });
    } catch (e) {
        return errorResponse(e);
    }
}
