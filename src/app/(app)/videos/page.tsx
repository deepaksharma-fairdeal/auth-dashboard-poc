"use client";

import { ChevronRight, CircleAlert, CircleCheck, Clapperboard, CloudUpload, Film, LoaderCircle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { Alert, Empty, isWorking, PageHead, Skeleton, StatusBadge } from "@/components/ui";
import { timeAgo, useApi } from "@/lib/client";

type Row = { id: string; title: string; status: string; error: string | null; durationSec: number; products: number; createdAt?: string };
type List = { page: number; limit: number; total: number; videos: Row[] };
type Counts = Record<"all" | "uploading" | "processing" | "tagging" | "ready" | "failed", number>;

const LIMIT = 15;
const FILTERS: { key: string; label: string }[] = [
    { key: "", label: "All" },
    { key: "ready", label: "Ready" },
    { key: "tagging", label: "Tagging" },
    { key: "processing", label: "Extracting" },
    { key: "uploading", label: "Uploading" },
    { key: "failed", label: "Failed" },
];

function Stat({ label, value, icon: Icon, tint, on, onClick, i }: { label: string; value?: number; icon: typeof Film; tint: string; on?: boolean; onClick?: () => void; i: number }) {
    return (
        <div className={`card stat lift ${on ? "on" : ""}`} style={{ ["--tint" as string]: tint, ["--i" as string]: i } as CSSProperties} onClick={onClick}>
            <div className="label">
                <span className="ico" style={{ background: `color-mix(in srgb, ${tint} 12%, white)`, color: tint }}>
                    <Icon size={16} />
                </span>
                {label}
            </div>
            <div className="value">{value ?? <Skeleton w={48} h={28} style={{ marginTop: 4 }} />}</div>
        </div>
    );
}

export default function VideosPage() {
    const router = useRouter();
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);

    const q = new URLSearchParams({ page: String(page), limit: String(LIMIT), ...(status ? { status } : {}) });
    const working = (d: List) => d.videos.some(v => isWorking(v.status));
    const list = useApi<List>(`/api/videos?${q}`, working, 5000);
    const counts = useApi<Counts>("/api/videos/counts", c => c.uploading + c.processing + c.tagging > 0, 5000);
    const c = counts.data;
    const data = list.data;
    const pages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;
    const pick = (s: string) => {
        setStatus(s);
        setPage(1);
    };

    return (
        <div className="page">
            <PageHead title="Videos" sub="Every shoppable video and where it is in the pipeline.">
                <button className="btn" onClick={() => { list.reload(); counts.reload(); }}>
                    <RefreshCw size={16} /> Refresh
                </button>
                <Link href="/videos/upload" className="btn primary">
                    <CloudUpload size={17} /> Upload video
                </Link>
            </PageHead>

            <div className="stats stagger">
                <Stat i={0} label="All videos" value={c?.all} icon={Film} tint="#0d6efd" on={status === ""} onClick={() => pick("")} />
                <Stat i={1} label="Ready" value={c?.ready} icon={CircleCheck} tint="#388e3c" on={status === "ready"} onClick={() => pick("ready")} />
                <Stat i={2} label="In progress" value={c ? c.uploading + c.processing + c.tagging : undefined} icon={LoaderCircle} tint="#7c5cff" on={["tagging", "processing", "uploading"].includes(status)} onClick={() => pick("tagging")} />
                <Stat i={3} label="Failed" value={c?.failed} icon={CircleAlert} tint="#d9342b" on={status === "failed"} onClick={() => pick("failed")} />
            </div>

            <div className="card" style={{ padding: "16px 8px 8px" }}>
                <div style={{ padding: "0 8px 14px" }}>
                    <div className="pills">
                        {FILTERS.map(f => (
                            <button key={f.key} className={status === f.key ? "on" : ""} onClick={() => pick(f.key)}>
                                {f.label}
                                {c && <span className="count">{f.key ? c[f.key as keyof Counts] : c.all}</span>}
                            </button>
                        ))}
                    </div>
                </div>

                {list.error && <div style={{ padding: "0 8px 8px" }}><Alert>{list.error}</Alert></div>}

                {!data && !list.error && (
                    <div style={{ padding: "0 14px 10px", display: "flex", flexDirection: "column", gap: 18 }}>
                        {Array.from({ length: 5 }, (_, i) => (
                            <div key={i} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                                <Skeleton w={38} h={38} r={10} />
                                <div style={{ flex: 1 }}><Skeleton w="40%" /><Skeleton w="22%" h={10} style={{ marginTop: 7 }} /></div>
                                <Skeleton w={70} h={22} r={20} />
                            </div>
                        ))}
                    </div>
                )}

                {data && data.videos.length === 0 && (
                    <Empty icon={Clapperboard} title={status ? `No ${FILTERS.find(f => f.key === status)?.label.toLowerCase()} videos` : "No videos yet"}>
                        {!status && <p style={{ margin: "4px 0 16px" }}>Upload a video and the pipeline tags its products.</p>}
                        {!status && <Link href="/videos/upload" className="btn primary"><CloudUpload size={17} /> Upload a video</Link>}
                    </Empty>
                )}

                {data && data.videos.length > 0 && (
                    <div className="table-wrap">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Video</th>
                                <th>Status</th>
                                <th className="num hide-sm">Length</th>
                                <th className="num">Products</th>
                                <th className="hide-sm">Uploaded</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody className="stagger" key={`${status}-${page}`}>
                            {data.videos.map((v, i) => (
                                <tr key={v.id} style={{ ["--i" as string]: i } as CSSProperties} onClick={() => router.push(`/videos/${v.id}`)}>
                                    <td>
                                        <div className="title-cell">
                                            <div className="thumb"><Film size={18} /></div>
                                            <div style={{ minWidth: 0 }}>
                                                <b>{v.title || "Untitled"}</b>
                                                {v.error ? <div className="err">{v.error}</div> : <div className="id">{v.id}</div>}
                                            </div>
                                        </div>
                                    </td>
                                    <td><StatusBadge status={v.status} /></td>
                                    <td className="num hide-sm">{v.durationSec ? `${Math.round(v.durationSec)}s` : "–"}</td>
                                    <td className="num"><b>{v.status === "ready" ? v.products : "–"}</b></td>
                                    <td className="hide-sm muted">{timeAgo(v.createdAt)}</td>
                                    <td className="num"><ChevronRight size={18} className="go" /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    </div>
                )}
            </div>

            {pages > 1 && (
                <div className="pager">
                    <button className="btn sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                    <span>Page {page} of {pages}</span>
                    <button className="btn sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</button>
                </div>
            )}
        </div>
    );
}
