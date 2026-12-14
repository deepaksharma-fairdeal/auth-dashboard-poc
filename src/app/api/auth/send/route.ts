/** POST { env, contact } → api-main /api/auth/admin/otp/send (the DMS login code, on WhatsApp and SMS). */
import { apiMain, errorResponse } from "@/lib/api-main";
import { isEnvName } from "@/lib/envs";
import { fingerprint, setEnv } from "@/lib/session";

export async function POST(request: Request) {
    try {
        const { env, contact } = await request.json();
        if (!isEnvName(env)) return Response.json({ error: "That environment is not available here" }, { status: 400 });
        if (!/^\d{10}$/.test(String(contact ?? ""))) return Response.json({ error: "Enter a 10-digit phone number" }, { status: 400 });
        await setEnv(env);
        await apiMain(env, "/api/auth/admin/otp/send", {
            method: "POST",
            // A string: api-main checks config demoAccounts.includes(contact), and UAT lists the demo numbers as strings.
            body: { contact: String(contact), fingerprintId: await fingerprint() },
            forwardedFor: request.headers.get("x-forwarded-for"),
        });
        return Response.json({ sent: true });
    } catch (e) {
        return errorResponse(e);
    }
}
