"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import StoreMatches from "@/components/store-matches";
import { STATUS_COLORS, timeAgo, useApi } from "@/lib/client";

type Seen = { brand: string; name: string; packSize: string; confidence: number; firstSec: number };
type Detail = {
    id: string;
    title: string;
    status: string;
    error: string | null;
    durationSec: number;
    products: number;
    createdAt?: string;
    updatedAt?: string;
    fileKey: string | null;
    model: string;
    playbackUrl: string | null;
    timings: Record<string, number> | null;
    seen: Seen[];
};

const STEPS = [
    { key: "uploading", label: "Uploaded to S3" },
    { key: "processing", label: "Frames extracted (Lambda)" },
    { key: "tagging", label: "Products tagged (Bedrock)" },
    { key: "ready", label: "Ready in the feed" },
];
const ORDER = ["uploading", "processing", "tagging", "ready"];

function stepState(stepKey: string, status: string): string {
    if (status === "ready") return "done";
    const at = ORDER.indexOf(status === "failed" ? "tagging" : status);
    const i = ORDER.indexOf(stepKey);
    if (i < at) return "done";
    if (i === at) return status === "failed" ? "fail" : "active";
    return "";
}

function VideoDetail() {
    const { id } = useParams<{ id: string }>();
    const { data: v, error } = useApi<Detail>(`/api/videos/${id}`, d => d.status !== "ready" && d.status !== "failed");
    const finished = v?.status === "ready" || v?.status === "failed";

    if (error && !v) return <div className="error">{error}</div>;
    if (!v) return <p className="sub">Loading…</p>;

    return (
        <>
            <p className="hint" style={{ marginBottom: 8 }}><Link href="/videos">← Videos</Link></p>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <h1 style={{ margin: 0 }}>{v.title || v.id}</h1>
                <span className={`badge ${STATUS_COLORS[v.status] ?? "gray"}`}>{v.status}</span>
            </div>

            <div className="grid2">
                <div className="card">
                    <h2>Progress</h2>
                    <ul className="steps">
                        {STEPS.map(s => (
                            <li key={s.key} className={stepState(s.key, v.status)}>
                                <span className="dot" />
                                {s.label}
                            </li>
                        ))}
                    </ul>
                    {v.status === "uploading" && <div className="hint">S3 starts the Lambda by itself; this page refreshes every few seconds.</div>}
                    {v.status === "tagging" && <div className="hint">Tagging needs the consumer running (APP_MODE=consumer) on this environment.</div>}
                    {v.error && <div className="error">{v.error}</div>}
                    {error && <div className="error">{error}</div>}

                    <dl className="kv" style={{ marginTop: 16 }}>
                        <dt>Video id</dt><dd>{v.id}</dd>
                        <dt>S3 key</dt><dd>{v.fileKey ?? "–"}</dd>
                        <dt>Length</dt><dd>{v.durationSec ? `${Math.round(v.durationSec)} s` : "–"}</dd>
                        <dt>Model</dt><dd>{v.model || "–"}</dd>
                        <dt>Uploaded</dt><dd>{timeAgo(v.createdAt)}</dd>
                        <dt>Last change</dt><dd>{timeAgo(v.updatedAt)}</dd>
                        {v.timings && Object.entries(v.timings).map(([k, ms]) => (
                            <span key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{k.endsWith("Ms") ? `${(ms / 1000).toFixed(1)} s` : ms}</dd></span>
                        ))}
                    </dl>
                </div>

                <div className="card">
                    <h2>Video</h2>
                    {v.playbackUrl ? <video src={v.playbackUrl} controls preload="metadata" /> : <p className="sub">No playable file yet.</p>}
                </div>
            </div>

            <div className="card">
                <h2>Seen in the video ({v.seen.length})</h2>
                {v.seen.length === 0 ? (
                    <p className="sub" style={{ margin: 0 }}>{finished ? "Nothing was recognised." : "Shows up once tagging finishes."}</p>
                ) : (
                    <table>
                        <thead>
                            <tr><th>At</th><th>Brand</th><th>Product</th><th>Pack</th><th className="num">Confidence</th></tr>
                        </thead>
                        <tbody>
                            {v.seen.map((s, i) => (
                                <tr key={i}>
                                    <td>{Math.floor(s.firstSec / 60)}:{String(Math.floor(s.firstSec % 60)).padStart(2, "0")}</td>
                                    <td>{s.brand || "–"}</td>
                                    <td>{s.name}</td>
                                    <td>{s.packSize || "–"}</td>
                                    <td className="num">{Math.round(s.confidence * 100)}%</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {v.status === "ready" && <StoreMatches videoId={v.id} />}
        </>
    );
}

export default function VideoPage() {
    return (
        <Suspense fallback={<p className="sub">Loading…</p>}>
            <VideoDetail />
        </Suspense>
    );
}
