/**
 * The api-main environments this dashboard can point at. Safe to import from client components: only names and
 * labels, no secrets (the URLs are in api-main.ts, from API_MAIN_LOCAL / API_MAIN_UAT).
 *
 * `next dev` shows the Local / UAT switch. Any build (Vercel) is UAT only: "local" is refused everywhere, server
 * side included, so a deployed dashboard can never be pointed at someone's laptop.
 */
export const ALL_ENVS = ["local", "uat"] as const;
export type EnvName = (typeof ALL_ENVS)[number];

/** True under `next dev`. Next inlines NODE_ENV, so this is the same on the server and in the browser. */
export const DEV_MODE = process.env.NODE_ENV === "development";

export const ENV_NAMES: readonly EnvName[] = DEV_MODE ? ALL_ENVS : ["uat"];
export const DEFAULT_ENV: EnvName = ENV_NAMES[0];
export const CAN_SWITCH_ENV = ENV_NAMES.length > 1;

export const ENV_LABELS: Record<EnvName, string> = { local: "Local", uat: "UAT" };

/** An environment this build allows (in a deployed build, only "uat"). */
export const isEnvName = (v: unknown): v is EnvName => typeof v === "string" && (ENV_NAMES as readonly string[]).includes(v);
