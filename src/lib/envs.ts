/**
 * The api-main environments this dashboard can point at. Override the URLs with API_MAIN_LOCAL / API_MAIN_UAT in
 * .env.local. Safe to import from client components: only names and labels, no secrets.
 */
export const ENV_NAMES = ["local", "uat"] as const;
export type EnvName = (typeof ENV_NAMES)[number];

export const ENV_LABELS: Record<EnvName, string> = { local: "Local", uat: "UAT" };

export const isEnvName = (v: unknown): v is EnvName => typeof v === "string" && (ENV_NAMES as readonly string[]).includes(v);
