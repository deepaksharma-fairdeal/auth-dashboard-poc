"use client";

import { useRef } from "react";

/** Six boxes for the DMS login code: typing moves on, backspace moves back, pasting fills them all. */
export default function OtpInput({ value, onChange, onComplete, disabled }: { value: string; onChange: (v: string) => void; onComplete?: (v: string) => void; disabled?: boolean }) {
    const refs = useRef<(HTMLInputElement | null)[]>([]);
    const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

    function set(next: string, focus: number) {
        const clean = next.replace(/\D/g, "").slice(0, 6);
        onChange(clean);
        refs.current[Math.min(focus, 5)]?.focus();
        if (clean.length === 6) onComplete?.(clean);
    }

    return (
        <div className="otp">
            {digits.map((d, i) => (
                <input
                    key={i}
                    ref={el => {
                        refs.current[i] = el;
                    }}
                    className="input"
                    inputMode="numeric"
                    autoComplete={i === 0 ? "one-time-code" : "off"}
                    aria-label={`Digit ${i + 1}`}
                    maxLength={6}
                    value={d}
                    disabled={disabled}
                    autoFocus={i === 0}
                    onFocus={e => e.target.select()}
                    onChange={e => {
                        const typed = e.target.value.replace(/\D/g, "");
                        if (!typed) return;
                        // A paste or autofill into one box carries the whole code.
                        if (typed.length > 1) return set(typed, typed.length);
                        set(value.slice(0, i) + typed + value.slice(i + 1), i + 1);
                    }}
                    onKeyDown={e => {
                        if (e.key === "Backspace") {
                            e.preventDefault();
                            if (d) set(value.slice(0, i) + value.slice(i + 1), i);
                            else if (i > 0) set(value.slice(0, i - 1) + value.slice(i), i - 1);
                        } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
                        else if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
                    }}
                />
            ))}
        </div>
    );
}
