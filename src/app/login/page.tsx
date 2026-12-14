"use client";

import { ArrowLeft, ArrowRight, LoaderCircle, Palette, ScanSearch, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import OtpInput from "@/components/otp-input";
import { Alert } from "@/components/ui";
import { postJson } from "@/lib/client";
import { CAN_SWITCH_ENV, DEFAULT_ENV, ENV_LABELS, ENV_NAMES, type EnvName } from "@/lib/envs";

const RESEND_SEC = 30;

const FEATURES = [
    { icon: Zap, title: "Upload once, tagged in seconds", text: "Frames to S3, products found by the vision model" },
    { icon: ScanSearch, title: "Matched to every store", text: "See what each warehouse sells from a video" },
    { icon: Palette, title: "Splash, per platform", text: "Festive splash screens on Android and iOS" },
];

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
    const [wait, setWait] = useState(0);

    useEffect(() => {
        if (wait <= 0) return;
        const t = setTimeout(() => setWait(w => w - 1), 1000);
        return () => clearTimeout(t);
    }, [wait]);

    async function send() {
        setBusy(true);
        setError("");
        try {
            await postJson("/api/auth/send", { env, contact });
            setStep("otp");
            setOtp("");
            setWait(RESEND_SEC);
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            setBusy(false);
        }
    }

    async function verify(code = otp) {
        if (code.length !== 6 || busy) return;
        setBusy(true);
        setError("");
        try {
            await postJson("/api/auth/verify", { env, contact, otp: code });
            router.replace(next);
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
            setOtp("");
            setBusy(false);
        }
    }

    return (
        <div className="login">
            <section className="login-art">
                <span className="blob a" />
                <span className="blob b" />
                <span className="blob c" />
                <div className="sb-brand" style={{ padding: 0 }}>
                    <div className="sb-logo">
                        <Sparkles size={19} />
                    </div>
                    <div>
                        <b>Agentic admin</b>
                        <span>FairDeal</span>
                    </div>
                </div>
                <div>
                    <h1>
                        Shoppable videos, <em>tagged by AI</em>.
                    </h1>
                    <p>Upload a video, watch the pipeline tag every product in it, and control what the app shows on launch.</p>
                </div>
                <div className="features stagger">
                    {FEATURES.map(({ icon: Icon, title, text }, i) => (
                        <div className="feature" key={title} style={{ ["--i" as string]: i + 2 }}>
                            <div className="fi">
                                <Icon size={17} />
                            </div>
                            <div>
                                <b>{title}</b>
                                <span>{text}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="login-form">
                <div className="login-card">
                    {step === "phone" ? (
                        <form
                            key="phone"
                            className="swap"
                            onSubmit={e => {
                                e.preventDefault();
                                send();
                            }}
                        >
                            <h2>Welcome back</h2>
                            <p className="lead">
                                Sign in with your DMS phone number{CAN_SWITCH_ENV ? "." : <> on <span className="env-pill">{ENV_LABELS[env]}</span></>}
                            </p>

                            {CAN_SWITCH_ENV && (
                                <label className="field">
                                    <span>Environment</span>
                                    <div className="pills" style={{ display: "flex" }}>
                                        {ENV_NAMES.map(e => (
                                            <button key={e} type="button" className={e === env ? "on" : ""} style={{ flex: 1, justifyContent: "center" }} onClick={() => setEnv(e)}>
                                                {ENV_LABELS[e]}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="hint">Local and UAT have separate DMS users and logins.</div>
                                </label>
                            )}

                            <label className="field">
                                <span>Phone number</span>
                                <div className="phone-input">
                                    <span className="cc">+91</span>
                                    <input className="input" type="tel" inputMode="numeric" maxLength={10} placeholder="98765 43210" value={contact} onChange={e => setContact(e.target.value.replace(/\D/g, ""))} autoFocus />
                                </div>
                            </label>

                            <button className="btn primary lg block" style={{ marginTop: 20 }} disabled={busy || contact.length !== 10}>
                                {busy ? <LoaderCircle size={18} className="spin" /> : <>Send code <ArrowRight size={17} /></>}
                            </button>
                        </form>
                    ) : (
                        <form
                            key="otp"
                            className="swap"
                            onSubmit={e => {
                                e.preventDefault();
                                verify();
                            }}
                        >
                            <button type="button" className="crumb link-btn" style={{ color: "var(--muted)" }} onClick={() => { setStep("phone"); setError(""); }} disabled={busy}>
                                <ArrowLeft size={15} /> Change number
                            </button>
                            <h2>Enter the code</h2>
                            <p className="lead">
                                Sent on WhatsApp and SMS to <b style={{ color: "var(--text)" }}>+91 {contact}</b>
                            </p>
                            <OtpInput value={otp} onChange={setOtp} onComplete={verify} disabled={busy} />
                            <button className="btn primary lg block" style={{ marginTop: 20 }} disabled={busy || otp.length !== 6}>
                                {busy ? <LoaderCircle size={18} className="spin" /> : <><ShieldCheck size={17} /> Sign in</>}
                            </button>
                            <p className="hint" style={{ textAlign: "center", marginTop: 14 }}>
                                Didn&apos;t get it?{" "}
                                <button type="button" className="link-btn" disabled={busy || wait > 0} onClick={() => send()}>
                                    {wait > 0 ? `Send again in ${wait}s` : "Send again"}
                                </button>
                            </p>
                        </form>
                    )}
                    {error && <Alert>{error}</Alert>}
                </div>
            </section>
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
