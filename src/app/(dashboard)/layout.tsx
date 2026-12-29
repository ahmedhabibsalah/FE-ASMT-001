import { redirect } from "next/navigation";
import { SessionProvider } from "@/features/auth/session-provider";
import { UserMenu } from "@/features/auth/user-menu";
import { getCurrentSession } from "@/server/current-session";

export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  // This only protects the page. Every API route checks the session itself.
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  return (
    <SessionProvider initialSession={session}>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <p className="font-semibold">Service Operations</p>
          <UserMenu />
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
        {children}
      </main>
    </SessionProvider>
  );
}
