import "server-only";
import { ApiError } from "./api-main";
import type { EnvName } from "./envs";
import { currentEnv, tokenFor } from "./session";

/** The current environment and its token, or a 401 the page turns into "sign in again". */
export async function requireSession(): Promise<{ env: EnvName; token: string }> {
    const env = await currentEnv();
    const token = await tokenFor(env);
    if (!token) throw new ApiError(401, `Not signed in to ${env.toUpperCase()}`);
    return { env, token };
}
