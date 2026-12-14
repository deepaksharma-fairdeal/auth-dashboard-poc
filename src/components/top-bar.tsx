"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/client";
import { CAN_SWITCH_ENV, ENV_LABELS, ENV_NAMES, type EnvName } from "@/lib/envs";

const LINKS = [
    { href: "/videos", label: "Videos", exact: true },
    { href: "/videos/upload", label: "Upload", exact: true },
    { href: "/splash", label: "Splash", exact: false },
];

export default function TopBar({ env, userName }: { env: EnvName; userName: string | null }) {
    const path = usePathname();
    const router = useRouter();
    const [busy, setBusy] = useState(false);

    const isOn = (href: string, exact: boolean) => (exact ? path === href : path.startsWith(href)) || (href === "/videos" && /^\/videos\/[a-f0-9]{24}/.test(path));

    async function switchEnv(next: EnvName) {
        if (next === env || busy) return;
        setBusy(true);
        try {
            const r = await postJson<{ signedIn: boolean }>("/api/env", { env: next });
            if (r.signedIn) router.refresh();
            else router.push(`/login?next=${encodeURIComponent(path)}`);
        } finally {
            setBusy(false);
        }
    }

    async function logout() {
        setBusy(true);
        try {
            await postJson("/api/auth/logout", {});
        } finally {
            router.push("/login");
        }
    }

    return (
        <header className="topbar">
            <div className="topbar-inner">
                <span className="brand">Agentic admin</span>
                <nav className="nav">
                    {LINKS.map(l => (
                        <Link key={l.href} href={l.href} className={isOn(l.href, l.exact) ? "on" : ""}>
                            {l.label}
                        </Link>
                    ))}
                </nav>
                <span className="spacer" />
                {!CAN_SWITCH_ENV && <span className={`env-badge ${env}`}>{ENV_LABELS[env]}</span>}
                {CAN_SWITCH_ENV && (
                <div className="seg" title="Which api-main this dashboard talks to">
                    {ENV_NAMES.map(e => (
                        <button key={e} className={e === env ? "on" : ""} onClick={() => switchEnv(e)} disabled={busy}>
                            {ENV_LABELS[e]}
                        </button>
                    ))}
                </div>
                )}
                {userName && <span className="who">{userName}</span>}
                <button className="btn small" onClick={logout} disabled={busy}>
                    Log out
                </button>
            </div>
        </header>
    );
}
