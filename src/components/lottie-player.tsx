"use client";

import { useEffect, useRef, useState } from "react";
import type { AnimationItem } from "lottie-web";

type Props = {
    /** Where to GET the animation JSON from (same origin). */
    src: string;
    /** "slice" fills the box and crops (the app's CENTER_CROP); "meet" fits inside it. */
    fit: "slice" | "meet";
    /** Bump to play it again from the start. */
    run: number;
    className?: string;
    onState: (s: { status: "loading" | "ok" | "error"; message?: string }) => void;
};

/**
 * Plays a Lottie once, like the app's splash does (repeatCount 0), with lottie-web's light SVG player.
 * Give it a new `key` when `src` changes, so it starts over in the loading state.
 */
export default function LottiePlayer({ src, fit, run, className, onState }: Props) {
    const box = useRef<HTMLDivElement>(null);
    const anim = useRef<AnimationItem | null>(null);
    const [failed, setFailed] = useState(false);
    const report = useRef(onState);
    useEffect(() => {
        report.current = onState;
    });

    useEffect(() => {
        let alive = true;
        report.current({ status: "loading" });
        (async () => {
            const res = await fetch(src);
            const body = await res.json().catch(() => null);
            if (!res.ok) throw new Error(body?.error || `Could not load the animation (${res.status})`);
            const { default: lottie } = await import("lottie-web/build/player/lottie_light");
            if (!alive || !box.current) return;
            anim.current = lottie.loadAnimation({
                container: box.current,
                renderer: "svg",
                loop: false,
                autoplay: true,
                animationData: body,
                rendererSettings: { preserveAspectRatio: `xMidYMid ${fit}` },
            });
            anim.current.addEventListener("data_failed", () => {
                setFailed(true);
                report.current({ status: "error", message: "lottie-web could not read this animation" });
            });
            report.current({ status: "ok" });
        })().catch(e => {
            if (!alive) return;
            setFailed(true);
            report.current({ status: "error", message: e instanceof Error ? e.message : String(e) });
        });
        return () => {
            alive = false;
            anim.current?.destroy();
            anim.current = null;
        };
    }, [src, fit]);

    useEffect(() => {
        if (run > 0) anim.current?.goToAndPlay(0, true);
    }, [run]);

    return <div ref={box} className={className} style={failed ? { display: "none" } : undefined} aria-hidden />;
}
