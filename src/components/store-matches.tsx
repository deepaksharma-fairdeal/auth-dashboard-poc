"use client";

import { Package, Play, Search, Store } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { Alert, Empty, fmtSec } from "@/components/ui";
import { call } from "@/lib/client";

type Product = {
    id: string;
    name: string;
    brandName: string | null;
    size: string | null;
    sellingPrice: number | null;
    mrp: number | null;
    quantity: number;
    image: string | null;
    firstSec: number;
    matchStatus: string;
};

/** What a buyer of one warehouse sees under this video: the app feed's matched products, with price and stock. */
export default function StoreMatches({ videoId, onSeek }: { videoId: string; onSeek: (sec: number) => void }) {
    const [storeId, setStoreId] = useState("");
    const [products, setProducts] = useState<Product[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const valid = /^[a-f0-9]{24}$/i.test(storeId.trim());

    async function check(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            localStorage.setItem("aa_store", storeId.trim());
            const r = await call<{ video: { products: Product[] } | null }>(`/api/feed?storeId=${encodeURIComponent(storeId.trim())}&id=${videoId}`);
            if (!r.video) throw new Error("This video is not in that store's feed.");
            setProducts(r.video.products);
        } catch (err) {
            setProducts(null);
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="card">
            <div className="card-head">
                <h2>Matched in a store</h2>
                <Store size={17} className="muted" />
            </div>
            <form onSubmit={check} className="store-form">
                <input
                    className="input"
                    placeholder="Warehouse (seller) id"
                    value={storeId}
                    onFocus={() => !storeId && setStoreId(localStorage.getItem("aa_store") ?? "")}
                    onChange={e => setStoreId(e.target.value)}
                />
                <button className="btn primary" disabled={busy || !valid}>
                    <Search size={16} /> {busy ? "Checking…" : "Check"}
                </button>
            </form>
            <div className="hint">The products a buyer of that warehouse sees under this video, with its price and stock.</div>
            {error && <Alert>{error}</Alert>}
            {products && products.length === 0 && (
                <Empty icon={Package} title="Nothing sold here">
                    None of the products in the video is in this store&apos;s catalogue.
                </Empty>
            )}
            {products && products.length > 0 && (
                <div className="products stagger">
                    {products.map((p, i) => (
                        <div className="product lift" key={p.id} style={{ ["--i" as string]: i } as CSSProperties}>
                            <div className="img">
                                {/* eslint-disable-next-line @next/next/no-img-element -- catalogue images come from many hosts */}
                                {p.image ? <img src={p.image} alt="" /> : <Package size={28} />}
                            </div>
                            <b>{p.name}</b>
                            <div className="price">
                                <strong>{p.sellingPrice != null ? `₹${p.sellingPrice}` : "–"}</strong>
                                {p.mrp && p.mrp !== p.sellingPrice ? <s>₹{p.mrp}</s> : null}
                            </div>
                            <div className="foot">
                                <span className={`badge ${p.matchStatus === "matched" ? "green" : "amber"}`}>{p.matchStatus.replace("_", " ")}</span>
                                <span>{p.quantity} in stock</span>
                            </div>
                            <button className="btn sm ghost" style={{ alignSelf: "flex-start", paddingLeft: 6 }} onClick={() => onSeek(p.firstSec)}>
                                <Play size={12} fill="currentColor" /> at {fmtSec(p.firstSec)}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
