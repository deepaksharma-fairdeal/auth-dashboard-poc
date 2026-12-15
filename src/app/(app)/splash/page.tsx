"use client";

import { Image as ImageIcon, LoaderCircle, RotateCcw, Save, Smartphone, Wand } from "lucide-react";
import { useState } from "react";
import SplashPreview, { splashDefaults } from "@/components/splash-preview";
import { useToast } from "@/components/toast";
import { Alert, Empty, PageHead, Skeleton } from "@/components/ui";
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
const HEX = /^#[0-9a-fA-F]{6}$/;

const TYPES = [
    { key: "image", icon: ImageIcon, label: "Image", note: "PNG, JPEG, WebP" },
    { key: "lottie", icon: Wand, label: "Animation", note: "Lottie JSON" },
    { key: "default", icon: RotateCcw, label: "Built-in", note: "Reset to default" },
] as const;

/** The form → api-main's body: only fields that were filled in, dates as ISO with offset. */
function toBody(f: Form): Record<string, unknown> {
    const body: Record<string, unknown> = { type: f.type, platform: f.platform };
    if (f.type === "default") return body;
    body.fileUrl = f.fileUrl.trim();
    if (f.layout) body.layout = f.layout;
    if (f.title.trim()) body.title = f.title.trim();
    if (f.background) body.background = f.background;
    if (f.textColor) body.textColor = f.textColor;
    if (f.durationMs) body.durationMs = Number(f.durationMs);
    if (f.startsAt) body.startsAt = new Date(f.startsAt).toISOString();
    if (f.endsAt) body.endsAt = new Date(f.endsAt).toISOString();
    return body;
}

function ColorField({ label, value, placeholder, onChange }: { label: string; value: string; placeholder: string; onChange: (v: string) => void }) {
    return (
        <label className="field">
            <span>{label}</span>
            <div className="color-input">
                <input type="color" value={HEX.test(value) ? value : placeholder} onChange={e => onChange(e.target.value.toUpperCase())} aria-label={`${label} picker`} />
                <input className="input" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
            </div>
        </label>
    );
}

function LiveCampaign({ list }: { list: Campaign[] }) {
    const c = list[0];
    if (!c) return <Empty icon={Smartphone} title="Built-in splash">Nothing is set for this platform.</Empty>;
    const asset = c.assets[0];
    return (
        <div className="campaign swap">
            <div className="sw" style={{ background: c.background }}>{asset?.kind === "lottie" ? <Wand size={18} /> : <ImageIcon size={18} />}</div>
            <div className="body">
                <b>
                    {c.title || (asset?.kind === "lottie" ? "Animation" : "Image")} <span className="badge blue">v{c.version}</span>
                </b>
                {asset && <a href={asset.url} target="_blank" rel="noreferrer">{asset.url}</a>}
                <span>
                    {new Date(c.startsAt).toLocaleDateString()} → {new Date(c.endsAt).toLocaleDateString()} · at least {c.durationMs / 1000}s on screen
                </span>
            </div>
        </div>
    );
}

export default function SplashPage() {
    const toast = useToast();
    const [f, setF] = useState<Form>(EMPTY);
    const [tab, setTab] = useState<"android" | "ios">("android");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const live = useApi<Live>("/api/splash/campaigns");

    const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(prev => ({ ...prev, [k]: v }));
    const needsFile = f.type !== "default";
    // What api-main fills in for an empty colour, shown as the placeholder so the editor knows what they get.
    const defaults = splashDefaults(f);

    async function save(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            const r = await postJson<{ platforms: Record<string, { version: number }> }>("/api/splash", toBody(f));
            toast("ok", `Saved: ${Object.entries(r.platforms).map(([p, s]) => `${p} v${s.version}`).join(", ")}`);
            live.reload();
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="page">
            <PageHead title="Splash screen" sub="What the agentic app shows on launch. Phones pick a change up on their next fetch." />

            <div className="grid-splash">
                <form className="card" onSubmit={save}>
                    <label className="field">
                        <span>Type</span>
                        <div className="choice">
                            {TYPES.map(({ key, icon: Icon, label, note }) => (
                                <button type="button" key={key} className={f.type === key ? "on" : ""} onClick={() => set("type", key)}>
                                    <Icon size={20} />
                                    {label}
                                    <small>{note}</small>
                                </button>
                            ))}
                        </div>
                    </label>

                    <label className="field">
                        <span>Platform</span>
                        <div className="pills">
                            {(["both", "android", "ios"] as const).map(p => (
                                <button type="button" key={p} className={f.platform === p ? "on" : ""} onClick={() => set("platform", p)}>
                                    {p === "both" ? "Android & iOS" : p === "ios" ? "iOS" : "Android"}
                                </button>
                            ))}
                        </div>
                    </label>

                    {needsFile && (
                        <div className="swap" key="file-fields">
                            <label className="field">
                                <span>File URL</span>
                                <input className="input" type="url" required placeholder="https://… (public, up to 5 MB)" value={f.fileUrl} onChange={e => set("fileUrl", e.target.value)} />
                                <div className="hint">api-main downloads it once to check and hash it; phones download it from this URL.</div>
                            </label>

                            <label className="field">
                                <span>Layout</span>
                                <div className="pills">
                                    {(["", "fullscreen", "center"] as const).map(l => (
                                        <button type="button" key={l || "default"} className={f.layout === l ? "on" : ""} onClick={() => set("layout", l)}>
                                            {l === "" ? `Default (${f.type === "image" ? "fullscreen" : "center"})` : l === "fullscreen" ? "Fullscreen" : "Center"}
                                        </button>
                                    ))}
                                </div>
                            </label>

                            <label className="field">
                                <span>Title under the animation</span>
                                <input className="input" maxLength={40} placeholder="e.g. Happy Diwali" value={f.title} onChange={e => set("title", e.target.value)} />
                            </label>

                            <div className="row">
                                <ColorField label="Background" value={f.background} placeholder={defaults.background} onChange={v => set("background", v)} />
                                <ColorField label="Text colour" value={f.textColor} placeholder={defaults.textColor} onChange={v => set("textColor", v)} />
                            </div>

                            <div className="row">
                                <label className="field">
                                    <span>Starts</span>
                                    <input className="input" type="datetime-local" value={f.startsAt} onChange={e => set("startsAt", e.target.value)} />
                                </label>
                                <label className="field">
                                    <span>Ends</span>
                                    <input className="input" type="datetime-local" value={f.endsAt} onChange={e => set("endsAt", e.target.value)} />
                                </label>
                                <label className="field">
                                    <span>Min. on screen (ms)</span>
                                    <input className="input" type="number" min={500} max={8000} step={100} placeholder="500 – 8000" value={f.durationMs} onChange={e => set("durationMs", e.target.value)} />
                                </label>
                            </div>
                            <div className="hint">Empty dates: from now for 30 days.</div>
                        </div>
                    )}

                    <button className="btn primary lg block" style={{ marginTop: 22 }} disabled={busy || (needsFile && !f.fileUrl.trim())}>
                        {busy ? <LoaderCircle size={18} className="spin" /> : f.type === "default" ? <RotateCcw size={17} /> : <Save size={17} />}
                        {busy ? "Saving…" : f.type === "default" ? "Reset to built-in splash" : "Save splash"}
                    </button>
                    {error && <Alert>{error}</Alert>}
                </form>

                <div className="stack" style={{ position: "sticky", top: 24 }}>
                    <div className="card">
                        <div className="card-head">
                            <h2>Preview</h2>
                            <span className="sub">as the app draws it</span>
                        </div>
                        <SplashPreview {...f} />
                    </div>
                    <div className="card">
                        <div className="card-head">
                            <h2>Live now</h2>
                            <div className="pills">
                                {(["android", "ios"] as const).map(p => (
                                    <button key={p} className={tab === p ? "on" : ""} onClick={() => setTab(p)}>
                                        {p === "ios" ? "iOS" : "Android"}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {live.error && <Alert>{live.error}</Alert>}
                        {!live.data && !live.error && <Skeleton h={72} r={14} />}
                        {live.data && <LiveCampaign key={tab} list={live.data[tab]} />}
                    </div>
                </div>
            </div>
        </div>
    );
}
