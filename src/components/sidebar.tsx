"use client";

import { Clapperboard, CloudUpload, LogOut, Palette, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/client";
import { CAN_SWITCH_ENV, ENV_LABELS, ENV_NAMES, type EnvName } from "@/lib/envs";

const LINKS = [
    { href: "/videos", label: "Videos", icon: Clapperboard, match: (p: string) => p === "/videos" || /^\/videos\/[a-f0-9]{24}/.test(p) },
    { href: "/videos/upload", label: "Upload", icon: CloudUpload, match: (p: string) => p === "/videos/upload" },
    { href: "/splash", label: "Splash screen", icon: Palette, match: (p: string) => p.startsWith("/splash") },
];

const initials = (name: string) =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(w => w[0]?.toUpperCase())
        .join("") || "?";

export default function Sidebar({ env, userName, contact }: { env: EnvName; userName: string | null; contact: string | null }) {
    const path = usePathname();
    const router = useRouter();
    const [busy, setBusy] = useState(false);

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
        <aside className="sidebar">
            <div className="sb-brand">
                <div className="sb-logo">
                    <Sparkles size={19} />
                </div>
                <div>
                    <b>Agentic admin</b>
                    <span>FairDeal · shoppable video</span>
                </div>
            </div>

            <div className="sb-label">Manage</div>
            <nav className="sb-nav">
                {LINKS.map(({ href, label, icon: Icon, match }) => (
                    <Link key={href} href={href} className={`sb-link ${match(path) ? "on" : ""}`}>
                        <Icon size={18} />
                        {label}
                    </Link>
                ))}
            </nav>

            <div className="sb-spacer" />

            {CAN_SWITCH_ENV ? (
                <div className="sb-env" title="Which api-main this dashboard talks to">
                    {ENV_NAMES.map(e => (
                        <button key={e} className={e === env ? "on" : ""} onClick={() => switchEnv(e)} disabled={busy}>
                            {ENV_LABELS[e]}
                        </button>
                    ))}
                </div>
            ) : (
                <div className="sb-env-fixed">
                    Environment <span className="env-pill">{ENV_LABELS[env]}</span>
                </div>
            )}

            <div className="sb-user">
                <div className="avatar">{initials(userName ?? "")}</div>
                <div className="who">
                    <div className="name">{userName ?? "Signed in"}</div>
                    {contact && <div className="sub">+91 {contact}</div>}
                </div>
                <button className="icon-btn" onClick={logout} disabled={busy} title="Log out" aria-label="Log out">
                    <LogOut size={17} />
                </button>
            </div>
        </aside>
    );
}
