"use client";

import dynamic from "next/dynamic";
import { ErrorMessage } from "@/components/error-message";
import { useNow } from "@/lib/use-now";
import { ProviderList } from "./provider-list";
import { useProviders } from "./use-providers";

// Leaflet needs the browser's window object, so it can't render on the server.
const ProviderMap = dynamic(() => import("./provider-map"), {
  ssr: false,
  loading: () => <p className="p-8 text-center">Loading map…</p>,
});

export function LiveOperations() {
  const providers = useProviders();
  const now = useNow(1_000);

  function renderContent() {
    if (providers.isPending) {
      return (
        <p role="status" className="p-8 text-center text-slate-600">
          Loading providers…
        </p>
      );
    }
    if (!providers.data) {
      return (
        <ErrorMessage
          title="Providers could not be loaded"
          error={providers.error}
          onRetry={() => providers.refetch()}
          isRetrying={providers.isFetching}
        />
      );
    }
    const { items } = providers.data;
    if (items.length === 0) {
      return <p className="p-8 text-center">There are no providers yet.</p>;
    }
    return (
      <div className="grid lg:grid-cols-3">
        <div className="h-96 lg:col-span-2 lg:h-128">
          <ProviderMap providers={items} now={now} />
        </div>
        <div
          role="region"
          aria-label="Provider details"
          tabIndex={0}
          className="border-slate-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-700 lg:h-128 lg:overflow-y-auto lg:border-l"
        >
          <ProviderList providers={items} now={now} />
        </div>
      </div>
    );
  }

  return (
    <section aria-labelledby="live-heading" className="space-y-4">
      <h2 id="live-heading" className="text-lg font-semibold">
        Live operations
      </h2>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {renderContent()}
      </div>
    </section>
  );
}
