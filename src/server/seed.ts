import type {
  Coordinates,
  Provider,
  ProviderStatus,
  RequestStatus,
  ServiceRequest,
} from "@/domain/types";

const MINUTE = 60_000;
const CAIRO: Coordinates = { lat: 30.0444, lng: 31.2357 };

const PROVIDER_SEED: ReadonlyArray<[name: string, status: ProviderStatus]> = [
  ["Omar Farouk", "busy"],
  ["Mona Adel", "busy"],
  ["Karim Nabil", "busy"],
  ["Salma Hany", "busy"],
  ["Youssef Tarek", "busy"],
  ["Nour Samir", "available"],
  ["Hassan Magdy", "available"],
  ["Dina Sherif", "offline"],
];

const CUSTOMERS = [
  "Laila Mostafa",
  "Ali Ramadan",
  "Farida Khaled",
  "Mahmoud Essam",
  "Hana Wael",
  "Tamer Fathy",
  "Rania Ashraf",
  "Sherif Gamal",
  "Yasmin Hossam",
];

const REQUEST_COUNTS: Record<RequestStatus, number> = {
  pending: 12,
  accepted: 5,
  completed: 14,
  cancelled: 5,
};

/** Spreads points around Cairo without randomness, so every run looks the same. */
function pointNearCairo(index: number): Coordinates {
  const angle = index * 2.4;
  const radius = 0.02 + (index % 7) * 0.012;
  return {
    lat: Number((CAIRO.lat + Math.sin(angle) * radius).toFixed(6)),
    lng: Number((CAIRO.lng + Math.cos(angle) * radius).toFixed(6)),
  };
}

function createProviders(now: Date): Provider[] {
  return PROVIDER_SEED.map(([name, status], index) => ({
    id: `PRV-${String(index + 1).padStart(3, "0")}`,
    name,
    status,
    location: pointNearCairo(index),
    // The offline provider starts with an old location to show the stale state.
    locationUpdatedAt: new Date(
      now.getTime() - (status === "offline" ? 30 * MINUTE : 0),
    ).toISOString(),
    version: 1,
  }));
}

function pickProviderId(
  status: RequestStatus,
  index: number,
  providers: Provider[],
): string | null {
  switch (status) {
    case "accepted": {
      // One active request per busy provider.
      const busy = providers.filter((provider) => provider.status === "busy");
      return busy[index].id;
    }
    case "completed":
      return providers[index % providers.length].id;
    case "pending":
    case "cancelled":
      return null;
  }
}

function createRequests(now: Date, providers: Provider[]): ServiceRequest[] {
  const slots = (
    Object.entries(REQUEST_COUNTS) as [RequestStatus, number][]
  ).flatMap(([status, count]) =>
    Array.from({ length: count }, (_, index) => ({ status, index })),
  );

  return slots.map(({ status, index }, position) => {
    // 7 shares no factor with the 36 requests, so ages are mixed across statuses.
    const ageInMinutes = (((position * 7) % slots.length) + 1) * 25;
    const createdAt = now.getTime() - ageInMinutes * MINUTE;
    const updatedAt =
      status === "pending" ? createdAt : createdAt + 10 * MINUTE;

    return {
      id: `REQ-${1001 + position}`,
      customerName: CUSTOMERS[position % CUSTOMERS.length],
      providerId: pickProviderId(status, index, providers),
      status,
      pickup: pointNearCairo(position + 10),
      destination: pointNearCairo(position + 50),
      createdAt: new Date(createdAt).toISOString(),
      updatedAt: new Date(updatedAt).toISOString(),
      version: 1,
    };
  });
}

export function createSeedData(now: Date) {
  const providers = createProviders(now);
  return { providers, requests: createRequests(now, providers) };
}
