"use client";

import { Image as ImageIcon, Sparkles, Wand } from "lucide-react";

export type PreviewProps = {
    type: "image" | "lottie" | "default";
    fileUrl: string;
    layout: "" | "fullscreen" | "center";
    title: string;
    background: string;
    textColor: string;
};

const isUrl = (s: string) => /^https?:\/\/\S+$/.test(s.trim());

/** A phone showing roughly what the splash will look like. Lottie files are drawn as a placeholder. */
export default function SplashPreview(p: PreviewProps) {
    const layout = p.layout || (p.type === "image" ? "fullscreen" : "center");
    const bg = p.type === "default" ? "linear-gradient(160deg, #0d6efd, #052c65)" : p.background || (p.type === "image" ? "#000000" : "#24073D");
    const url = isUrl(p.fileUrl) ? p.fileUrl.trim() : "";

    return (
        <div className="phone">
            <div className="phone-screen" style={{ background: bg }}>
                {p.type === "default" && (
                    <div className="builtin">
                        <div className="sb-logo" style={{ width: 64, height: 64, borderRadius: 18 }}>
                            <Sparkles size={30} />
                        </div>
                        Built-in splash
                    </div>
                )}
                {p.type === "image" &&
                    (url ? (
                        // eslint-disable-next-line @next/next/no-img-element -- any URL the editor types in
                        <img key={url + layout} src={url} alt="" className={layout === "fullscreen" ? "full" : "center"} />
                    ) : (
                        <div className="lottie" style={{ color: "#fff" }}>
                            <ImageIcon size={34} />
                        </div>
                    ))}
                {p.type === "lottie" && (
                    <div className={`lottie ${layout === "fullscreen" ? "full" : ""}`} style={{ color: p.textColor || "#fff" }}>
                        <Wand size={34} />
                    </div>
                )}
                {p.type !== "default" && p.title.trim() && (
                    <div className="title" style={{ color: p.textColor || "#ffffff" }}>
                        {p.title}
                    </div>
                )}
            </div>
        </div>
    );
}
