"use client";

import Link from "next/link";
import { useState } from "react";
import { STATUS_COLORS, timeAgo, useApi } from "@/lib/client";

type Row = { id: string; title: string; status: string; error: string | null; durationSec: number; products: number; createdAt?: string };
type List = { page: number; limit: number; total: number; videos: Row[] };

const FILTERS = ["", "uploading", "tagging", "ready", "failed"];
const LIMIT = 20;

export default function VideosPage() {
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const q = new URLSearchParams({ page: String(page), limit: String(LIMIT), ...(status ? { status } : {}) });
    // Keep refreshing while anything on screen is still being worked on.
    const { data, error } = useApi<List>(`/api/videos?${q}`, d => d.videos.some(v => v.status !== "ready" && v.status !== "failed"), 5000);

    const pages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

    return (
        <>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 12, marginBottom: 16 }}>
                <div>
                    <h1>Videos</h1>
                    <p className="sub" style={{ margin: 0 }}>
                        Shoppable videos, newest first{data ? ` · ${data.total} in all` : ""}
                    </p>
                </div>
                <div style={{ flex: "none", display: "flex", gap: 8 }}>
                    <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} style={{ width: 150 }}>
                        {FILTERS.map(f => (
                            <option key={f} value={f}>{f || "All statuses"}</option>
                        ))}
                    </select>
                    <Link href="/videos/upload" className="btn primary">Upload video</Link>
                </div>
            </div>

            <div className="card" style={{ padding: "6px 14px" }}>
                {error && <div className="error">{error}</div>}
                {!data && !error && <p className="sub">Loading…</p>}
                {data && data.videos.length === 0 && <p className="sub" style={{ margin: "14px 0" }}>No videos{status ? ` with status ${status}` : ""}.</p>}
                {data && data.videos.length > 0 && (
                    <table>
                        <thead>
                            <tr>
                                <th>Title</th>
                                <th>Status</th>
                                <th className="num">Length</th>
                                <th className="num">Products</th>
                                <th>Uploaded</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.videos.map(v => (
                                <tr key={v.id}>
                                    <td>
                                        <Link href={`/videos/${v.id}`}>{v.title || v.id}</Link>
                                        {v.error && <div className="hint" style={{ color: "var(--red)" }}>{v.error.slice(0, 140)}</div>}
                                    </td>
                                    <td><span className={`badge ${STATUS_COLORS[v.status] ?? "gray"}`}>{v.status}</span></td>
                                    <td className="num">{v.durationSec ? `${Math.round(v.durationSec)} s` : "–"}</td>
                                    <td className="num">{v.status === "ready" ? v.products : "–"}</td>
                                    <td className="hint" style={{ marginTop: 0 }}>{timeAgo(v.createdAt)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {pages > 1 && (
                <div className="pager">
                    <button className="btn small" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                    <span>Page {page} of {pages}</span>
                    <button className="btn small" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</button>
                </div>
            )}
        </>
    );
}
