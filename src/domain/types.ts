export const REQUEST_STATUSES = [
  "pending",
  "accepted",
  "completed",
  "cancelled",
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const PROVIDER_STATUSES = ["available", "busy", "offline"] as const;
export type ProviderStatus = (typeof PROVIDER_STATUSES)[number];

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Provider {
  id: string;
  name: string;
  status: ProviderStatus;
  location: Coordinates;
  locationUpdatedAt: string;
  /** Increases on every change, so clients can ignore duplicate or older events. */
  version: number;
}

export interface ServiceRequest {
  id: string;
  customerName: string;
  providerId: string | null;
  status: RequestStatus;
  pickup: Coordinates;
  destination: Coordinates;
  createdAt: string;
  updatedAt: string;
  /** Increases on every change, so clients can ignore duplicate or older events. */
  version: number;
}
