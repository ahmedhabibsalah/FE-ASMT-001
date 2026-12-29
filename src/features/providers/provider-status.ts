import type { Provider, ProviderStatus } from "@/domain/types";

/** Providers report every 2 seconds, so this means several missed updates. */
const STALE_AFTER_MS = 15_000;

export const PROVIDER_STATUS_LABELS: Record<ProviderStatus, string> = {
  available: "Available",
  busy: "Busy",
  offline: "Offline",
};

export const PROVIDER_STATUS_COLORS: Record<ProviderStatus, string> = {
  available: "bg-green-600",
  busy: "bg-blue-700",
  offline: "bg-slate-500",
};

export function isLocationStale(provider: Provider, now: number): boolean {
  return now - Date.parse(provider.locationUpdatedAt) > STALE_AFTER_MS;
}

export function formatAge(isoDate: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(isoDate)) / 1000));
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds} sec ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} hr ago`;
}
