"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { postJson } from "@/lib/client";
import { CAN_SWITCH_ENV, DEFAULT_ENV, ENV_LABELS, ENV_NAMES, type EnvName } from "@/lib/envs";

function LoginForm() {
    const router = useRouter();
    const params = useSearchParams();
    const nextParam = params.get("next") ?? "";
    const next = nextParam.startsWith("/") && !nextParam.startsWith("/login") ? nextParam : "/videos";
    const [env, setEnv] = useState<EnvName>(DEFAULT_ENV);
    const [contact, setContact] = useState("");
    const [otp, setOtp] = useState("");
    const [step, setStep] = useState<"phone" | "otp">("phone");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(params.get("expired") ? "Your session expired. Sign in again." : "");

    async function send(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            await postJson("/api/auth/send", { env, contact });
            setStep("otp");
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            setBusy(false);
        }
    }

    async function verify(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            await postJson("/api/auth/verify", { env, contact, otp });
            router.replace(next.startsWith("/") ? next : "/videos");
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
            setBusy(false);
        }
    }

    return (
        <div className="login-wrap">
            <div className="card login-card">
                <h1>Agentic admin</h1>
                <p className="sub">Sign in with your DMS phone number{CAN_SWITCH_ENV ? "" : ` (${ENV_LABELS[DEFAULT_ENV]})`}.</p>

                {CAN_SWITCH_ENV && (<>
                <label>Environment</label>
                <div className="seg">
                    {ENV_NAMES.map(e => (
                        <button key={e} type="button" className={e === env ? "on" : ""} disabled={step === "otp"} onClick={() => setEnv(e)}>
                            {ENV_LABELS[e]}
                        </button>
                    ))}
                </div>
                <div className="hint">Local and UAT have separate DMS users and logins.</div>
                </>)}

                {step === "phone" ? (
                    <form onSubmit={send}>
                        <label htmlFor="contact">Phone number</label>
                        <input id="contact" type="tel" inputMode="numeric" maxLength={10} placeholder="10-digit number" value={contact} onChange={e => setContact(e.target.value.replace(/\D/g, ""))} autoFocus />
                        <button className="btn primary block" disabled={busy || contact.length !== 10}>
                            {busy ? "Sending…" : "Send code"}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={verify}>
                        <label htmlFor="otp">Code sent to {contact}</label>
                        <input id="otp" type="text" inputMode="numeric" maxLength={6} placeholder="WhatsApp or SMS code" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))} autoFocus />
                        <button className="btn primary block" disabled={busy || otp.length < 4}>
                            {busy ? "Checking…" : "Sign in"}
                        </button>
                        <button type="button" className="btn block" onClick={() => { setStep("phone"); setOtp(""); setError(""); }} disabled={busy}>
                            Change number
                        </button>
                    </form>
                )}
                {error && <div className="error">{error}</div>}
            </div>
        </div>
    );
}

export default function LoginPage() {
    return (
        <Suspense>
            <LoginForm />
        </Suspense>
    );
}
