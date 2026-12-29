import type { Provider } from "@/domain/types";
import {
  formatAge,
  isLocationStale,
  PROVIDER_STATUS_COLORS,
  PROVIDER_STATUS_LABELS,
} from "./provider-status";

interface ProviderListProps {
  providers: Provider[];
  now: number;
}

/** The same information as the map, for people who can't use the map. */
export function ProviderList({ providers, now }: ProviderListProps) {
  return (
    <ul aria-label="Providers" className="divide-y divide-slate-100">
      {providers.map((provider) => (
        <li key={provider.id} className="flex items-start gap-3 px-4 py-3">
          <span
            aria-hidden="true"
            className={`mt-1.5 size-2.5 shrink-0 rounded-full ${PROVIDER_STATUS_COLORS[provider.status]}`}
          />
          <div className="min-w-0 flex-1 text-sm">
            <p className="flex justify-between gap-2">
              <span className="font-medium">{provider.name}</span>
              <span className="text-slate-600">
                {PROVIDER_STATUS_LABELS[provider.status]}
              </span>
            </p>
            <p className="text-slate-600 tabular-nums">
              {provider.location.lat.toFixed(4)},{" "}
              {provider.location.lng.toFixed(4)}
              {" · "}
              {formatAge(provider.locationUpdatedAt, now)}
            </p>
            {isLocationStale(provider, now) && (
              <p className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                Location out of date
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
