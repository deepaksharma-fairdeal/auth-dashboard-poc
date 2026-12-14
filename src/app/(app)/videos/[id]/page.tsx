"use client";

import { ArrowLeft, Check, CloudUpload, Cpu, Film, Play, ScanEye, Store, Timer, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useRef, type CSSProperties } from "react";
import StoreMatches from "@/components/store-matches";
import { Alert, Empty, fmtSec, isWorking, Skeleton, StatusBadge } from "@/components/ui";
import { timeAgo, useApi } from "@/lib/client";

type Seen = { brand: string; name: string; packSize: string; confidence: number; firstSec: number };
type Detail = {
    id: string;
    title: string;
    status: string;
    error: string | null;
    durationSec: number;
    createdAt?: string;
    updatedAt?: string;
    fileKey: string | null;
    model: string;
    playbackUrl: string | null;
    timings: Record<string, number> | null;
    seen: Seen[];
};

const STEPS = [
    { key: "uploading", icon: CloudUpload, title: "Uploaded to S3", wait: "Waiting for the file to arrive" },
    { key: "processing", icon: Film, title: "Frames extracted", wait: "Lambda is taking a frame a second" },
    { key: "tagging", icon: Cpu, title: "Products tagged", wait: "The vision model is reading the frames" },
    { key: "ready", icon: Store, title: "Live in the feed", wait: "" },
];
const ORDER = STEPS.map(s => s.key);

function stepState(key: string, status: string): "done" | "active" | "fail" | "" {
    if (status === "ready") return "done";
    const at = ORDER.indexOf(status === "failed" ? "tagging" : status);
    const i = ORDER.indexOf(key);
    if (i < at) return "done";
    if (i === at) return status === "failed" ? "fail" : "active";
    return "";
}

function Progress({ v }: { v: Detail }) {
    return (
        <div className="card">
            <div className="card-head">
                <h2>Pipeline</h2>
                <span className="sub">updated {timeAgo(v.updatedAt)}</span>
            </div>
            <ol className="steps">
                {STEPS.map(({ key, icon: Icon, title, wait }) => {
                    const s = stepState(key, v.status);
                    return (
                        <li key={key} className={`step ${s}`}>
                            <span className="mark">{s === "done" ? <Check size={16} strokeWidth={3} /> : s === "fail" ? <X size={16} strokeWidth={3} /> : <Icon size={15} />}</span>
                            <div>
                                <b>{title}</b>
                                <span>{s === "active" ? wait : s === "fail" ? "Stopped here" : s === "done" ? "Done" : "Up next"}</span>
                            </div>
                        </li>
                    );
                })}
            </ol>
            {v.error && <Alert>{v.error}</Alert>}
            {v.status === "uploading" && <Alert tone="info">S3 starts the frame extractor by itself. This page refreshes every few seconds.</Alert>}
            {v.status === "tagging" && <Alert tone="info">Tagging needs the consumer running on this environment (APP_MODE=consumer).</Alert>}
        </div>
    );
}

function SeenList({ v, onSeek }: { v: Detail; onSeek: (sec: number) => void }) {
    const finished = v.status === "ready" || v.status === "failed";
    return (
        <div className="card">
            <div className="card-head">
                <h2>Seen in the video</h2>
                <span className="badge blue">{v.seen.length} products</span>
            </div>
            {v.seen.length === 0 ? (
                <Empty icon={ScanEye} title={finished ? "Nothing recognised" : "Not tagged yet"}>
                    {finished ? "The model found no products it was sure about." : "Products show up here once tagging finishes."}
                </Empty>
            ) : (
                <div className="seen stagger">
                    {v.seen.map((s, i) => (
                        <button key={i} style={{ ["--i" as string]: i } as CSSProperties} onClick={() => onSeek(s.firstSec)} title="Jump to this moment">
                            <span className="t"><Play size={11} fill="currentColor" /> {fmtSec(s.firstSec)}</span>
                            <span className="n">
                                <b>{s.name}</b>
                                <span>{[s.brand, s.packSize].filter(Boolean).join(" · ") || "No brand read"}</span>
                            </span>
                            <span className="conf" style={{ ["--w" as string]: `${Math.round(s.confidence * 100)}%` } as CSSProperties}>
                                {Math.round(s.confidence * 100)}%<i />
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

function Facts({ v }: { v: Detail }) {
    const t = v.timings ?? {};
    return (
        <div className="card">
            <div className="card-head">
                <h2>Details</h2>
                <Timer size={17} className="muted" />
            </div>
            {t.totalMs != null && (
                <div className="timing" style={{ marginBottom: 16 }}>
                    <div><b>{(t.totalMs / 1000).toFixed(1)}s</b><span>tagging time</span></div>
                    <div><b>{t.frames ?? "–"}</b><span>frames read</span></div>
                    <div><b>{t.modelCalls ?? "–"}</b><span>model calls</span></div>
                </div>
            )}
            <dl className="kv">
                <dt>Video id</dt><dd>{v.id}</dd>
                <dt>S3 key</dt><dd>{v.fileKey ?? "–"}</dd>
                <dt>Length</dt><dd>{v.durationSec ? `${Math.round(v.durationSec)}s` : "–"}</dd>
                <dt>Model</dt><dd>{v.model || "–"}</dd>
                <dt>Uploaded</dt><dd>{timeAgo(v.createdAt)}</dd>
            </dl>
        </div>
    );
}

function LoadingDetail() {
    return (
        <div className="grid-detail">
            <Skeleton h={560} r={20} />
            <div className="stack">
                <div className="card"><Skeleton w="30%" h={16} /><Skeleton h={140} style={{ marginTop: 16 }} /></div>
                <div className="card"><Skeleton w="40%" h={16} /><Skeleton h={90} style={{ marginTop: 16 }} /></div>
            </div>
        </div>
    );
}

function VideoDetail() {
    const { id } = useParams<{ id: string }>();
    const player = useRef<HTMLVideoElement>(null);
    const { data: v, error } = useApi<Detail>(`/api/videos/${id}`, d => isWorking(d.status));

    function seek(sec: number) {
        const el = player.current;
        if (!el) return;
        el.currentTime = sec;
        el.play().catch(() => {}); // autoplay can be refused; the frame still moves
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    return (
        <div className="page">
            <Link href="/videos" className="crumb"><ArrowLeft size={15} /> All videos</Link>
            <div className="page-head">
                <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                    <h1>{v ? v.title || "Untitled" : <Skeleton w={260} h={28} />}</h1>
                    {v && <StatusBadge status={v.status} />}
                </div>
            </div>

            {error && !v && <Alert>{error}</Alert>}
            {!v && !error && <LoadingDetail />}
            {v && (
                <div className="grid-detail">
                    <div style={{ position: "sticky", top: 24 }}>
                        <div className="video-frame">
                            {v.playbackUrl ? (
                                <video ref={player} src={v.playbackUrl} controls playsInline preload="metadata" />
                            ) : (
                                <div className="placeholder"><Film size={34} />No playable file yet</div>
                            )}
                        </div>
                    </div>
                    <div className="stack">
                        <Progress v={v} />
                        <SeenList v={v} onSeek={seek} />
                        {v.status === "ready" && <StoreMatches videoId={v.id} onSeek={seek} />}
                        <Facts v={v} />
                    </div>
                </div>
            )}
        </div>
    );
}

export default function VideoPage() {
    return (
        <Suspense fallback={<div className="page"><LoadingDetail /></div>}>
            <VideoDetail />
        </Suspense>
    );
}
