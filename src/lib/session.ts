/**
 * Who is signed in, per environment, kept in httpOnly cookies so the DMS token never reaches page scripts.
 *
 *   aa_env            which api-main the dashboard talks to (local | uat)
 *   aa_token_<env>    the DMS session token api-main returned on OTP verify
 *   aa_user_<env>     name and phone for the header (only these fields; the login response has much more)
 *   aa_fp             a random id per browser, sent as fingerprintId on login like DMS does
 *
 * Local and UAT have separate user databases, so each has its own login.
 */
import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_ENV, isEnvName, type EnvName } from "./envs";

const THIRTY_DAYS = 30 * 24 * 60 * 60;
const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };

export type SessionUser = { name: string; contact: string };

export async function currentEnv(): Promise<EnvName> {
    const value = (await cookies()).get("aa_env")?.value;
    return isEnvName(value) ? value : DEFAULT_ENV;
}

export async function setEnv(env: EnvName): Promise<void> {
    (await cookies()).set("aa_env", env, { ...cookieOptions, maxAge: THIRTY_DAYS });
}

export async function tokenFor(env: EnvName): Promise<string | null> {
    return (await cookies()).get(`aa_token_${env}`)?.value ?? null;
}

export async function userFor(env: EnvName): Promise<SessionUser | null> {
    const raw = (await cookies()).get(`aa_user_${env}`)?.value;
    if (!raw) return null;
    try {
        return JSON.parse(raw) as SessionUser;
    } catch {
        return null; // a cookie from an older format; the header just shows no name
    }
}

export async function signIn(env: EnvName, token: string, user: SessionUser): Promise<void> {
    const jar = await cookies();
    jar.set(`aa_token_${env}`, token, { ...cookieOptions, maxAge: THIRTY_DAYS });
    jar.set(`aa_user_${env}`, JSON.stringify(user), { ...cookieOptions, maxAge: THIRTY_DAYS });
    jar.set("aa_env", env, { ...cookieOptions, maxAge: THIRTY_DAYS });
}

export async function signOut(env: EnvName): Promise<void> {
    const jar = await cookies();
    jar.delete(`aa_token_${env}`);
    jar.delete(`aa_user_${env}`);
}

export async function fingerprint(): Promise<string> {
    const jar = await cookies();
    const existing = jar.get("aa_fp")?.value;
    if (existing) return existing;
    const id = crypto.randomUUID();
    jar.set("aa_fp", id, { ...cookieOptions, maxAge: 365 * 24 * 60 * 60 });
    return id;
}
