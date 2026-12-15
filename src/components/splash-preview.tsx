"use client";

import { LoaderCircle, RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import LottiePlayer from "./lottie-player";

export type PreviewProps = {
    type: "image" | "lottie" | "default";
    fileUrl: string;
    layout: "" | "fullscreen" | "center";
    title: string;
    background: string;
    textColor: string;
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const isUrl = (s: string) => /^https?:\/\/\S+$/.test(s.trim());

/** Same test as api-main's isDark (service/agentic-splash/splash-campaign.ts). */
function isDark(hex: string): boolean {
    const n = parseInt(hex.slice(1, 7), 16);
    return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 140;
}

/** The app's DefaultCampaign (android splash/DefaultCampaign.kt, ios Splash/DefaultCampaign.swift). */
const BUILT_IN = { background: "#0D6EFD", textColor: "#FFFFFF", title: "Fairdeal Marketplace", slotDp: 112, animationDp: 300, animation: "/splash/built-in.json" };
/** SplashOverlay's CAMPAIGN_CENTRE_DP: a campaign's centre image or animation, with the title under it. */
const CAMPAIGN_DP = 240;

/**
 * What api-main saves when a field is left empty (controllers/agentic/splash.ts campaignFields): an image goes
 * full screen and a Lottie in the middle; the background is black full screen, else white; the text is white on
 * a dark background, else #1A1A1A. A colour that isn't #RRGGBB yet counts as empty.
 */
export function splashDefaults(p: Pick<PreviewProps, "type" | "layout" | "background">) {
    const layout = p.layout || (p.type === "image" ? "fullscreen" : "center");
    const background = HEX.test(p.background) ? p.background : layout === "fullscreen" ? "#000000" : "#FFFFFF";
    return { layout, background, textColor: isDark(background) ? "#FFFFFF" : "#1A1A1A" };
}

function useDebounced<T>(value: T, ms: number): T {
    const [v, setV] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setV(value), ms);
        return () => clearTimeout(t);
    }, [value, ms]);
    return v;
}

type Load = { status: "idle" | "loading" | "ok" | "error"; message?: string };

/**
 * The splash as the app draws it (android splash/SplashOverlay.kt), on a 411 × 914 dp phone scaled down:
 * - background colour, then a full-screen image or Lottie cropped to cover;
 * - a column centred on the screen: [invisible copy of the title][slot][title], so the slot's centre is the
 *   screen's centre; the centre image fits in the slot, a centre Lottie is drawn over it at the same size;
 * - the title is 28 sp bold, 16 dp under the slot. A Lottie plays once.
 */
export default function SplashPreview(p: PreviewProps) {
    const url = useDebounced(isUrl(p.fileUrl) ? p.fileUrl.trim() : "", 400);
    const [run, setRun] = useState(0);
    const [load, setLoad] = useState<Load & { key?: string }>({ status: "idle" });

    const builtIn = p.type === "default";
    const d = splashDefaults(p);
    const background = builtIn ? BUILT_IN.background : d.background;
    const textColor = builtIn ? BUILT_IN.textColor : HEX.test(p.textColor) ? p.textColor : d.textColor;
    const title = builtIn ? BUILT_IN.title : p.title.trim() || null;
    const fullscreen = !builtIn && d.layout === "fullscreen";
    const slotDp = builtIn ? BUILT_IN.slotDp : CAMPAIGN_DP;
    const animationDp = builtIn ? BUILT_IN.animationDp : CAMPAIGN_DP;

    const image = p.type === "image" && url ? url : null;
    const lottieSrc = builtIn ? BUILT_IN.animation : p.type === "lottie" && url ? `/api/splash/file?url=${encodeURIComponent(url)}` : null;
    const fileKey = image ?? lottieSrc ?? "";
    // A state from an earlier file doesn't count for this one.
    const state: Load = load.key === fileKey ? load : fileKey ? { status: "loading" } : { status: "idle" };
    const report = (s: Load) => setLoad({ ...s, key: fileKey });
    const imageEvents = {
        onLoad: () => report({ status: "ok" }),
        onError: () => report({ status: "error", message: "This URL did not load as an image" }),
    };
    const titleStyle: CSSProperties = { color: textColor };

    return (
        <div>
            <div className="phone">
                <div className="phone-screen" style={{ background, ["--slot" as string]: slotDp, ["--anim" as string]: animationDp }}>
                    {image && fullscreen && (
                        // eslint-disable-next-line @next/next/no-img-element -- any URL the editor types in
                        <img key={image} src={image} alt="" className="ps-fill" {...imageEvents} />
                    )}
                    {lottieSrc && (
                        <LottiePlayer key={lottieSrc + fullscreen} src={lottieSrc} fit={fullscreen ? "slice" : "meet"} run={run} onState={report}
                            className={fullscreen ? "ps-fill" : "ps-anim"} />
                    )}
                    <div className="ps-column">
                        {title && <div className="ps-title ps-spacer" aria-hidden>{title}</div>}
                        <div className="ps-slot">
                            {image && !fullscreen && (
                                // eslint-disable-next-line @next/next/no-img-element -- any URL the editor types in
                                <img key={image} src={image} alt="" {...imageEvents} />
                            )}
                        </div>
                        {title && <div className="ps-title" style={titleStyle}>{title}</div>}
                    </div>
                    {state.status === "loading" && <div className="ps-msg"><LoaderCircle size={15} className="spin" /> Loading the file…</div>}
                    {state.status === "error" && <div className="ps-msg error"><TriangleAlert size={15} /> {state.message}</div>}
                    {!builtIn && !url && <div className="ps-msg">Paste a file URL to see it here</div>}
                </div>
            </div>
            <div className="ps-foot">
                <span>Same sizes as the app, on a 411 × 914 dp phone</span>
                {lottieSrc && state.status === "ok" && (
                    <button type="button" className="link-btn" onClick={() => setRun(n => n + 1)}>
                        <RotateCcw size={13} /> Play again
                    </button>
                )}
            </div>
        </div>
    );
}
