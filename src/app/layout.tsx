import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Agentic admin",
    description: "Shoppable videos and splash for the agentic POC app",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}
