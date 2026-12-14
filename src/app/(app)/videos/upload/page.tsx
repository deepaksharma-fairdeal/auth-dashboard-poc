"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { call } from "@/lib/client";
import { uploadDirect } from "@/lib/direct-upload";
import { DEV_MODE } from "@/lib/envs";

const MAX_MB = 300;

export default function UploadPage() {
    const router = useRouter();
    const input = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [title, setTitle] = useState("");
    const [over, setOver] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [progress, setProgress] = useState<number | null>(null);

    function pick(f?: File) {
        if (!f) return;
        if (!/\.(mp4|mov|m4v)$/i.test(f.name)) return setError("Pick an .mp4, .mov or .m4v file");
        if (f.size > MAX_MB * 1024 * 1024) return setError(`The file is over ${MAX_MB} MB`);
        setError("");
        setFile(f);
    }

    async function upload() {
        if (!file) return;
        setBusy(true);
        setError("");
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
            router.push(`/videos/${videoId}`);
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
            setBusy(false);
            setProgress(null);
        }
    }

    return (
        <>
            <h1>Upload a video</h1>
            <p className="sub">It goes to S3; the frame-extractor Lambda and the consumer then tag the products in it.</p>
            <div className="card" style={{ maxWidth: 620 }}>
                <label>Video</label>
                <div
                    className={`drop ${over ? "over" : ""}`}
                    onClick={() => input.current?.click()}
                    onDragOver={e => { e.preventDefault(); setOver(true); }}
                    onDragLeave={() => setOver(false)}
                    onDrop={e => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
                >
                    {file ? (
                        <><b>{file.name}</b><br />{(file.size / 1024 / 1024).toFixed(1)} MB · click to change</>
                    ) : (
                        <><b>Choose a video</b> or drop it here<br /><span className="hint">.mp4, .mov or .m4v · up to {MAX_MB} MB and 5 minutes</span></>
                    )}
                </div>
                <input ref={input} type="file" accept=".mp4,.mov,.m4v,video/mp4,video/quicktime" hidden onChange={e => pick(e.target.files?.[0])} />

                <label htmlFor="title">Title</label>
                <input id="title" type="text" maxLength={120} placeholder={file ? file.name.replace(/\.[^.]+$/, "") : "Defaults to the file name"} value={title} onChange={e => setTitle(e.target.value)} />

                <button className="btn primary block" disabled={!file || busy} onClick={upload}>
                    {busy ? (progress === null ? "Uploading…" : `Uploading… ${progress}%`) : "Upload"}
                </button>
                {error && <div className="error">{error}</div>}
            </div>
        </>
    );
}
