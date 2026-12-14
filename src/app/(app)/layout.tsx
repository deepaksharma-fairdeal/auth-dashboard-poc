import { Suspense } from "react";
import TopBar from "@/components/top-bar";
import { currentEnv, userFor } from "@/lib/session";

/** Reads the cookies, so it streams in at request time while the rest of the page is prerendered. */
async function Header() {
    const env = await currentEnv();
    const user = await userFor(env);
    return <TopBar env={env} userName={user?.name ?? null} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
    return (
        <>
            <Suspense fallback={<header className="topbar"><div className="topbar-inner"><span className="brand">Agentic admin</span></div></header>}>
                <Header />
            </Suspense>
            <main className="shell">{children}</main>
        </>
    );
}
