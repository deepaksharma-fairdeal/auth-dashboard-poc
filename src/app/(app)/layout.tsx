import { Suspense } from "react";
import Sidebar from "@/components/sidebar";
import { ToastProvider } from "@/components/toast";
import { currentEnv, userFor } from "@/lib/session";

/** Reads the cookies, so it streams in at request time while the rest of the page is prerendered. */
async function SignedInSidebar() {
    const env = await currentEnv();
    const user = await userFor(env);
    return <Sidebar env={env} userName={user?.name ?? null} contact={user?.contact ?? null} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
    return (
        <ToastProvider>
            <div className="app">
                <Suspense fallback={<aside className="sidebar" />}>
                    <SignedInSidebar />
                </Suspense>
                <main className="main">{children}</main>
            </div>
        </ToastProvider>
    );
}
