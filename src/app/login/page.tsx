import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/login-form";
import { getCurrentSession } from "@/server/current-session";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentSession()) redirect("/");
  const { reason } = await searchParams;

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Service Operations</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">
          Sign in to open the dashboard.
        </p>
        {reason === "expired" && (
          <p
            role="status"
            className="mb-4 rounded-md bg-amber-100 p-3 text-sm text-amber-900"
          >
            Your session has expired. Sign in again to continue.
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}
