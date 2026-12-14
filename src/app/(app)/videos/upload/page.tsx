"use client";

import { CloudUpload, Cpu, Film, LoaderCircle, ScanSearch, Sparkles, Store, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/components/toast";
import { Alert, PageHead } from "@/components/ui";
import { call } from "@/lib/client";
import { uploadDirect } from "@/lib/direct-upload";
import { DEV_MODE } from "@/lib/envs";

const MAX_MB = 300;

const NEXT_STEPS = [
    { icon: CloudUpload, title: "Stored in S3", text: "The file goes straight to the video bucket." },
    { icon: Film, title: "Frames extracted", text: "A Lambda takes one frame a second." },
    { icon: Cpu, title: "Products tagged", text: "The vision model reads brand, name and pack size." },
    { icon: Store, title: "Live in the feed", text: "Matched to each store's catalogue when viewed." },
];

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function UploadPage() {
    const router = useRouter();
    const toast = useToast();
    const input = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [title, setTitle] = useState("");
    const [over, setOver] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [progress, setProgress] = useState<number | null>(null);

    const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
    useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

    function pick(f?: File) {
        if (!f) return;
        if (!/\.(mp4|mov|m4v)$/i.test(f.name)) return setError("Pick an .mp4, .mov or .m4v file.");
        if (f.size > MAX_MB * 1024 * 1024) return setError(`That file is ${mb(f.size)}; the limit is ${MAX_MB} MB.`);
        setError("");
        setFile(f);
    }

    async function upload() {
        if (!file) return;
        setBusy(true);
        setError("");
        setProgress(DEV_MODE ? null : 0);
        try {
            let videoId: string;
            if (DEV_MODE) {
                // Local: through this server, since the bucket has no CORS rule for localhost.
                const q = new URLSearchParams({ fileName: file.name, ...(title.trim() ? { title: title.trim() } : {}) });
                videoId = (await call<{ videoId: string }>(`/api/videos/upload?${q}`, { method: "POST", body: file })).videoId;
            } else {
                // Deployed (Vercel caps a request body at 4.5 MB): straight from the browser to S3.
                videoId = await uploadDirect(file, title.trim(), setProgress);
            }
            toast("ok", "Uploaded. Tagging starts in a moment.");
            router.push(`/videos/${videoId}`);
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
            setBusy(false);
            setProgress(null);
        }
    }

    return (
        <div className="page">
            <PageHead title="Upload a video" sub="Products in it are found and tagged automatically." />

            <div className="grid-upload">
                <div className="card">
                    {!file ? (
                        <div
                            className={`drop ${over ? "over" : ""}`}
                            onClick={() => input.current?.click()}
                            onDragOver={e => { e.preventDefault(); setOver(true); }}
                            onDragLeave={() => setOver(false)}
                            onDrop={e => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
                        >
                            <div className="big"><CloudUpload size={30} /></div>
                            <b>Drop a video here, or click to choose</b>
                            <span>.mp4, .mov or .m4v · up to {MAX_MB} MB and 5 minutes</span>
                        </div>
                    ) : (
                        <div className="file-card">
                            {preview && <video src={preview} muted playsInline autoPlay loop />}
                            <div className="meta">
                                <b>{file.name}</b>
                                <span className="muted">{mb(file.size)}</span>
                            </div>
                            {!busy && (
                                <button className="btn ghost sm" onClick={() => { setFile(null); setProgress(null); }} aria-label="Remove file">
                                    <X size={16} />
                                </button>
                            )}
                        </div>
                    )}
                    <input ref={input} type="file" accept=".mp4,.mov,.m4v,video/mp4,video/quicktime" hidden onChange={e => pick(e.target.files?.[0])} />

                    <label className="field" style={{ marginTop: 18 }}>
                        <span>Title</span>
                        <input className="input" maxLength={120} placeholder={file ? file.name.replace(/\.[^.]+$/, "") : "Defaults to the file name"} value={title} onChange={e => setTitle(e.target.value)} disabled={busy} />
                    </label>

                    {busy && (
                        <div className="swap">
                            <div className={`progress ${progress === null ? "indeterminate" : ""}`}>
                                <div style={progress === null ? undefined : { width: `${progress}%` }} />
                            </div>
                            <div className="hint">{progress === null ? "Uploading to S3…" : `Uploading to S3… ${progress}%`}</div>
                        </div>
                    )}

                    <button className="btn primary lg block" style={{ marginTop: 18 }} disabled={!file || busy} onClick={upload}>
                        {busy ? <><LoaderCircle size={18} className="spin" /> Uploading…</> : <><Sparkles size={17} /> Upload and tag</>}
                    </button>
                    {error && <Alert>{error}</Alert>}
                </div>

                <div className="card">
                    <div className="card-head">
                        <h2>What happens next</h2>
                        <ScanSearch size={18} className="muted" />
                    </div>
                    <ol className="how stagger">
                        {NEXT_STEPS.map(({ icon: Icon, title: t, text }, i) => (
                            <li key={t} style={{ ["--i" as string]: i }}>
                                <span className="n"><Icon size={16} /></span>
                                <div>
                                    <b>{t}</b>
                                    <span>{text}</span>
                                </div>
                            </li>
                        ))}
                    </ol>
                    <div className="hint" style={{ marginTop: 18 }}>A 1–2 minute video is usually ready in under a minute. You can leave the page; it keeps going.</div>
                </div>
            </div>
        </div>
    );
}
