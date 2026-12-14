/** POST → api-main logout for the current environment, then clear this dashboard's cookies for it. */
import { apiMain, errorResponse } from "@/lib/api-main";
import { currentEnv, signOut, tokenFor } from "@/lib/session";

export async function POST() {
    try {
        const env = await currentEnv();
        const token = await tokenFor(env);
        let warning: string | null = null;
        if (token) {
            try {
                await apiMain(env, "/api/auth/admin/logout", { method: "POST", token, body: {} });
            } catch (e) {
                // Signing out here still works; the api-main session just lives until it expires.
                warning = `api-main logout failed: ${e instanceof Error ? e.message : String(e)}`;
                console.error(warning);
            }
        }
        await signOut(env);
        return Response.json({ signedOut: true, warning });
    } catch (e) {
        return errorResponse(e);
    }
}
