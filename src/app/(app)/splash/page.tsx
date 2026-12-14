"use client";

import { useState } from "react";
import { postJson, useApi } from "@/lib/client";

type Asset = { slot: string; kind: string; url: string; sha256: string };
type Campaign = { id: string; version: number; startsAt: string; endsAt: string; background: string; title: string | null; textColor: string | null; durationMs: number; assets: Asset[] };
type Live = { android: Campaign[]; ios: Campaign[] };

type Form = {
    type: "image" | "lottie" | "default";
    platform: "both" | "android" | "ios";
    fileUrl: string;
    layout: "" | "fullscreen" | "center";
    title: string;
    background: string;
    textColor: string;
    durationMs: string;
    startsAt: string;
    endsAt: string;
};

const EMPTY: Form = { type: "image", platform: "both", fileUrl: "", layout: "", title: "", background: "", textColor: "", durationMs: "", startsAt: "", endsAt: "" };

/** The form → api-main's body: only fields that were filled in, dates as ISO with offset. */
function toBody(f: Form): Record<string, unknown> {
    const body: Record<string, unknown> = { type: f.type, platform: f.platform };
    if (f.type !== "default") body.fileUrl = f.fileUrl.trim();
    if (f.layout) body.layout = f.layout;
    if (f.title.trim()) body.title = f.title.trim();
    if (f.background) body.background = f.background;
    if (f.textColor) body.textColor = f.textColor;
    if (f.durationMs) body.durationMs = Number(f.durationMs);
    if (f.startsAt) body.startsAt = new Date(f.startsAt).toISOString();
    if (f.endsAt) body.endsAt = new Date(f.endsAt).toISOString();
    return body;
}

function CampaignCard({ platform, list }: { platform: string; list: Campaign[] }) {
    const c = list[0];
    return (
        <div className="card">
            <h2>{platform}</h2>
            {!c ? (
                <p className="sub" style={{ margin: 0 }}>Built-in splash (nothing set).</p>
            ) : (
                <dl className="kv">
                    <dt>Version</dt><dd>{c.version}</dd>
                    {c.assets.map(a => (
                        <span key={a.slot} style={{ display: "contents" }}>
                            <dt>{a.kind} ({a.slot})</dt>
                            <dd><a href={a.url} target="_blank" rel="noreferrer">{a.url}</a></dd>
                        </span>
                    ))}
                    <dt>Title</dt><dd>{c.title ?? "–"}</dd>
                    <dt>Background</dt><dd><span style={{ display: "inline-block", width: 12, height: 12, background: c.background, border: "1px solid var(--line)", verticalAlign: "middle", marginRight: 6 }} />{c.background}</dd>
                    <dt>Min. on screen</dt><dd>{c.durationMs} ms</dd>
                    <dt>Shows</dt><dd>{new Date(c.startsAt).toLocaleString()} → {new Date(c.endsAt).toLocaleString()}</dd>
                </dl>
            )}
        </div>
    );
}

export default function SplashPage() {
    const [f, setF] = useState<Form>(EMPTY);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [ok, setOk] = useState("");

    const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(prev => ({ ...prev, [k]: v }));

    const { data: live, error: liveError, reload } = useApi<Live>("/api/splash/campaigns");

    async function save(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError("");
        setOk("");
        try {
            const r = await postJson<{ platforms: Record<string, { version: number }> }>("/api/splash", toBody(f));
            const saved = Object.entries(r.platforms).map(([p, s]) => `${p} v${s.version}`).join(", ");
            setOk(`Saved: ${saved}. Phones pick it up on their next fetch and show it from the cold start after that.`);
            reload();
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            setBusy(false);
        }
    }

    const needsFile = f.type !== "default";

    return (
        <>
            <h1>Splash screen</h1>
            <p className="sub">What the agentic app shows on launch, per platform.</p>

            <div className="grid2">
                <form className="card" onSubmit={save}>
                    <h2>Set a splash</h2>
                    <div className="row">
                        <div>
                            <label>Type</label>
                            <select value={f.type} onChange={e => set("type", e.target.value as Form["type"])}>
                                <option value="image">Image (PNG, JPEG, WebP)</option>
                                <option value="lottie">Lottie animation (JSON)</option>
                                <option value="default">Back to built-in splash</option>
                            </select>
                        </div>
                        <div>
                            <label>Platform</label>
                            <select value={f.platform} onChange={e => set("platform", e.target.value as Form["platform"])}>
                                <option value="both">Android and iOS</option>
                                <option value="android">Android only</option>
                                <option value="ios">iOS only</option>
                            </select>
                        </div>
                    </div>

                    {needsFile && (
                        <>
                            <label htmlFor="fileUrl">File URL</label>
                            <input id="fileUrl" type="url" required placeholder="https://… (public, up to 5 MB)" value={f.fileUrl} onChange={e => set("fileUrl", e.target.value)} />
                            <div className="hint">api-main downloads it once to check it and hash it; phones download it from this URL.</div>

                            <div className="row">
                                <div>
                                    <label>Layout</label>
                                    <select value={f.layout} onChange={e => set("layout", e.target.value as Form["layout"])}>
                                        <option value="">Default ({f.type === "image" ? "fullscreen" : "center"})</option>
                                        <option value="fullscreen">Fullscreen</option>
                                        <option value="center">Center</option>
                                    </select>
                                </div>
                                <div>
                                    <label>Min. on screen (ms)</label>
                                    <input type="number" min={500} max={8000} step={100} placeholder="500 – 8000" value={f.durationMs} onChange={e => set("durationMs", e.target.value)} />
                                </div>
                            </div>

                            <label>Title under the animation</label>
                            <input type="text" maxLength={40} placeholder="e.g. Happy Diwali" value={f.title} onChange={e => set("title", e.target.value)} />

                            <div className="row">
                                <div>
                                    <label>Background</label>
                                    <input type="text" placeholder="#24073D" pattern="#[0-9a-fA-F]{6}" value={f.background} onChange={e => set("background", e.target.value)} />
                                </div>
                                <div>
                                    <label>Text colour</label>
                                    <input type="text" placeholder="#FFFFFF" pattern="#[0-9a-fA-F]{6}" value={f.textColor} onChange={e => set("textColor", e.target.value)} />
                                </div>
                            </div>

                            <div className="row">
                                <div>
                                    <label>Starts</label>
                                    <input type="datetime-local" value={f.startsAt} onChange={e => set("startsAt", e.target.value)} />
                                </div>
                                <div>
                                    <label>Ends</label>
                                    <input type="datetime-local" value={f.endsAt} onChange={e => set("endsAt", e.target.value)} />
                                </div>
                            </div>
                            <div className="hint">Empty: from now for 30 days.</div>
                        </>
                    )}

                    <button className="btn primary block" disabled={busy || (needsFile && !f.fileUrl.trim())}>
                        {busy ? "Saving…" : f.type === "default" ? "Reset to built-in splash" : "Save splash"}
                    </button>
                    {error && <div className="error">{error}</div>}
                    {ok && <div className="ok">{ok}</div>}
                </form>

                <div>
                    <h2 style={{ marginTop: 4 }}>Live now</h2>
                    {!live && !liveError && <p className="sub">Loading…</p>}
                    {liveError && <div className="error">{liveError}</div>}
                    {live && (
                        <>
                            <CampaignCard platform="Android" list={live.android} />
                            <CampaignCard platform="iOS" list={live.ios} />
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
