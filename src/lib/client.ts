"use client";

import { useEffect, useState } from "react";

/** fetch to this app's route handlers; an expired DMS session sends the user to /login. */
export async function call<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(path, init);
    const body = await res.json().catch(() => ({ error: `Server answered ${res.status}` }));
    if (!res.ok) {
        // On the login page a 401 is a wrong code, not an expired session: show it instead of reloading.
        if (body.relogin && !window.location.pathname.startsWith("/login")) {
            window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}&expired=1`;
        }
        throw new Error(body.error || `Error ${res.status}`);
    }
    return body as T;
}

export const postJson = <T>(path: string, data: unknown) =>
    call<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

export const STATUS_COLORS: Record<string, string> = {
    uploading: "gray",
    processing: "blue",
    tagging: "blue",
    ready: "green",
    failed: "red",
};

export function timeAgo(iso?: string): string {
    if (!iso) return "";
    const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.round(s / 60)} min ago`;
    if (s < 86400) return `${Math.round(s / 3600)} h ago`;
    return new Date(iso).toLocaleString();
}


const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * GET one of this app's routes. Refetches when `path` changes, on reload(), and every `intervalMs` while
 * `pollWhile(data)` is true (e.g. a video that is still being processed).
 */
export function useApi<T>(path: string, pollWhile?: (data: T) => boolean, intervalMs = 4000) {
    const [state, setState] = useState<{ data: T | null; error: string }>({ data: null, error: "" });
    const [tick, setTick] = useState(0);

    useEffect(() => {
        let alive = true;
        call<T>(path).then(
            data => alive && setState({ data, error: "" }),
            e => alive && setState(s => ({ ...s, error: message(e) })),
        );
        return () => {
            alive = false;
        };
    }, [path, tick]);

    const polling = Boolean(pollWhile && state.data && pollWhile(state.data));
    useEffect(() => {
        if (!polling) return;
        const t = setInterval(() => setTick(n => n + 1), intervalMs);
        return () => clearInterval(t);
    }, [polling, intervalMs]);

    return { data: state.data, error: state.error, reload: () => setTick(n => n + 1) };
}
