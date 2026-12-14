"use client";

import { useState } from "react";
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
export default function StoreMatches({ videoId }: { videoId: string }) {
    const [storeId, setStoreId] = useState("");
    const [products, setProducts] = useState<Product[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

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
            <h2>Matched in a store</h2>
            <form onSubmit={check} className="row" style={{ alignItems: "center" }}>
                <input type="text" placeholder="Warehouse (seller) id, e.g. 695f8d82fde083f16ff94cbd" value={storeId} onFocus={() => !storeId && setStoreId(localStorage.getItem("aa_store") ?? "")} onChange={e => setStoreId(e.target.value)} />
                <button className="btn" style={{ flex: "none" }} disabled={busy || !/^[a-f0-9]{24}$/i.test(storeId.trim())}>
                    {busy ? "Checking…" : "Check"}
                </button>
            </form>
            {error && <div className="error">{error}</div>}
            {products && products.length === 0 && <p className="sub" style={{ marginTop: 12 }}>None of the seen products is sold in this store.</p>}
            {products && products.length > 0 && (
                <table style={{ marginTop: 12 }}>
                    <thead>
                        <tr><th></th><th>Product</th><th className="num">Price</th><th className="num">Stock</th><th>Match</th></tr>
                    </thead>
                    <tbody>
                        {products.map(p => (
                            <tr key={p.id}>
                                <td style={{ width: 48 }}>{p.image && <img src={p.image} alt="" width={40} height={40} style={{ objectFit: "contain" }} />}</td>
                                <td>
                                    {p.name}
                                    <div className="hint">{[p.brandName, p.size].filter(Boolean).join(" · ")}</div>
                                </td>
                                <td className="num">{p.sellingPrice != null ? `₹${p.sellingPrice}` : "–"}{p.mrp ? <div className="hint">MRP ₹{p.mrp}</div> : null}</td>
                                <td className="num">{p.quantity}</td>
                                <td><span className={`badge ${p.matchStatus === "matched" ? "green" : "amber"}`}>{p.matchStatus}</span></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}
