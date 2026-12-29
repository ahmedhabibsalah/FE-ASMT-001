"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { createQueryClient } from "@/lib/query-client";

// A full page load also clears cached data that belonged to the old session.
function goToExpiredLogin() {
  window.location.replace("/login?reason=expired");
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient(goToExpiredLogin));

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
