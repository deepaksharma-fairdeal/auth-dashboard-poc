/**
 * POST { env, contact, otp } → api-main /api/auth/admin/otp/verify. Keeps the returned token in an httpOnly
 * cookie and only the user's name and phone: the response also carries the user's sessions and stored code.
 */
import { apiMain, ApiError, errorResponse } from "@/lib/api-main";
import { isEnvName } from "@/lib/envs";
import { fingerprint, signIn } from "@/lib/session";

type VerifyData = { token: string; user: { firstName?: string; lastName?: string; contact?: string } };

export async function POST(request: Request) {
    try {
        const { env, contact, otp } = await request.json();
        if (!isEnvName(env)) return Response.json({ error: "That environment is not available here" }, { status: 400 });
        if (!/^\d{4,6}$/.test(String(otp ?? ""))) return Response.json({ error: "Enter the code from WhatsApp or SMS" }, { status: 400 });
        const data = await apiMain<VerifyData>(env, "/api/auth/admin/otp/verify", {
            method: "POST",
            // Numbers, as DMS sends them: api-main compares the stored code with `!==`, and it is stored as a number.
            body: { contact: Number(contact), otp: Number(otp), fingerprintId: await fingerprint() },
            forwardedFor: request.headers.get("x-forwarded-for"),
        });
        if (!data?.token) return Response.json({ error: "api-main returned no token" }, { status: 502 });
        const name = [data.user?.firstName, data.user?.lastName].filter(Boolean).join(" ") || String(contact);
        await signIn(env, data.token, { name, contact: data.user?.contact ?? String(contact) });
        return Response.json({ signedIn: true, name });
    } catch (e) {
        // api-main answers a wrong or old code with a bare 401 "Not authorized".
        if (e instanceof ApiError && e.status === 401) {
            return Response.json({ error: "Wrong code. Use the latest code from WhatsApp or SMS." }, { status: 401 });
        }
        return errorResponse(e);
    }
}
