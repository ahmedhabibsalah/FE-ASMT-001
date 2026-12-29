"use client";

import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/button";
import type { UserRole } from "@/domain/auth";
import { apiPost } from "@/lib/api-client";
import { useUser } from "./session-provider";

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Operations Admin",
  viewer: "Read-only Viewer",
};

export function UserMenu() {
  const user = useUser();
  const logout = useMutation({
    mutationFn: () => apiPost<void>("/auth/logout"),
    // A full page load clears this user's cached data.
    onSuccess: () => window.location.replace("/login"),
  });

  return (
    <div className="flex items-center gap-4">
      <div className="text-right text-sm">
        <p className="font-medium">{user.name}</p>
        <p className="text-slate-600">{ROLE_LABELS[user.role]}</p>
        {logout.isError && (
          <p role="alert" className="text-red-700">
            Sign-out failed. Try again.
          </p>
        )}
      </div>
      <Button
        variant="secondary"
        disabled={logout.isPending || logout.isSuccess}
        onClick={() => logout.mutate()}
      >
        Sign out
      </Button>
    </div>
  );
}
