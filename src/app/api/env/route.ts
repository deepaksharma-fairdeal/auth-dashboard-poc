/** POST { env } → switch the api-main this dashboard talks to. Says whether that environment is signed in. */
import { errorResponse } from "@/lib/api-main";
import { isEnvName } from "@/lib/envs";
import { setEnv, tokenFor } from "@/lib/session";

export async function POST(request: Request) {
    try {
        const { env } = await request.json();
        if (!isEnvName(env)) return Response.json({ error: "Unknown environment" }, { status: 400 });
        await setEnv(env);
        return Response.json({ env, signedIn: Boolean(await tokenFor(env)) });
    } catch (e) {
        return errorResponse(e);
    }
}
