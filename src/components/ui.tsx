"use client";

import { CircleAlert, CircleCheck, Info, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

const STATUS: Record<string, { tone: string; label: string; live?: boolean }> = {
    uploading: { tone: "gray", label: "Uploading", live: true },
    processing: { tone: "violet", label: "Extracting", live: true },
    tagging: { tone: "blue", label: "Tagging", live: true },
    ready: { tone: "green", label: "Ready" },
    failed: { tone: "red", label: "Failed" },
};

export function StatusBadge({ status }: { status: string }) {
    const s = STATUS[status] ?? { tone: "gray", label: status };
    return (
        <span className={`badge ${s.tone} ${s.live ? "live" : ""}`}>
            <span className="dot" />
            {s.label}
        </span>
    );
}

export const isWorking = (status: string) => Boolean(STATUS[status]?.live);

export function Skeleton({ w = "100%", h = 14, r = 8, style }: { w?: number | string; h?: number; r?: number; style?: CSSProperties }) {
    return <div className="skeleton" style={{ width: w, height: h, borderRadius: r, ...style }} />;
}

export function Alert({ tone = "error", children }: { tone?: "error" | "ok" | "info"; children: ReactNode }) {
    const Icon = tone === "error" ? CircleAlert : tone === "ok" ? CircleCheck : Info;
    return (
        <div className={`alert ${tone}`} role={tone === "error" ? "alert" : "status"}>
            <Icon size={17} />
            <div>{children}</div>
        </div>
    );
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
    return (
        <div className="empty">
            <div className="icon">
                <Icon size={26} />
            </div>
            <b>{title}</b>
            {children}
        </div>
    );
}

export function PageHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
    return (
        <div className="page-head">
            <div>
                <h1>{title}</h1>
                {sub && <p>{sub}</p>}
            </div>
            {children && <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{children}</div>}
        </div>
    );
}

export const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
