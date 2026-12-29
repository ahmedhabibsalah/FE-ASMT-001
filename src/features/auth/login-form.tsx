"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { SubmitEvent } from "react";
import { Button } from "@/components/button";
import type { SessionInfo } from "@/domain/auth";
import { apiPost } from "@/lib/api-client";

const INPUT_CLASS =
  "mt-1 w-full rounded-md border border-slate-400 px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-700";

export function LoginForm() {
  const router = useRouter();
  const login = useMutation({
    mutationFn: (credentials: { email: string; password: string }) =>
      apiPost<SessionInfo>("/auth/login", credentials),
    onSuccess: () => router.replace("/"),
  });
  // Stay disabled after success too, until the dashboard replaces this page.
  const isBusy = login.isPending || login.isSuccess;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
  }

  return (
    // method="post" keeps the password out of the URL if JavaScript isn't ready.
    <form method="post" onSubmit={handleSubmit} className="space-y-4">
      <label className="block text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          className={INPUT_CLASS}
        />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={INPUT_CLASS}
        />
      </label>
      {login.isError && (
        <p role="alert" className="text-sm text-red-700">
          {login.error.message}
        </p>
      )}
      <Button type="submit" disabled={isBusy} className="w-full">
        {isBusy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
