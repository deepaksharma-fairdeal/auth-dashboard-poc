"use client";

import { postJson } from "./client";

type UploadUrl = { videoId: string; upload: { url: string; method: string; headers: Record<string, string> } };

/** PUT with progress. fetch can't report upload progress, XMLHttpRequest can. */
function put(url: string, headers: Record<string, string>, file: File, onProgress: (pct: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", url);
        for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
        xhr.upload.onprogress = e => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) return resolve();
            const code = xhr.responseText.match(/<Code>([^<]+)<\/Code>/)?.[1] ?? xhr.statusText;
            reject(new Error(`S3 refused the upload: ${xhr.status} ${code}`));
        };
        // A CORS refusal looks like a network error: the browser hides the reason from the page.
        xhr.onerror = () =>
            reject(new Error(`The browser could not upload to S3. The video bucket needs a CORS rule allowing PUT from ${window.location.origin} (or the network dropped).`));
        xhr.send(file);
    });
}

/** Ask api-main (through this app) for a presigned PUT, then send the file straight from the browser to S3. */
export async function uploadDirect(file: File, title: string, onProgress: (pct: number) => void): Promise<string> {
    const created = await postJson<UploadUrl>("/api/videos/upload-url", { fileName: file.name, sizeBytes: file.size, title });
    try {
        await put(created.upload.url, created.upload.headers, file, onProgress);
    } catch (e) {
        throw new Error(`${e instanceof Error ? e.message : e} Video ${created.videoId} stays "uploading".`);
    }
    return created.videoId;
}
