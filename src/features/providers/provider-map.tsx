import { divIcon } from "leaflet";
import "leaflet/dist/leaflet.css";
import { useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import type { Provider, ProviderStatus } from "@/domain/types";
import {
  formatAge,
  isLocationStale,
  PROVIDER_STATUS_COLORS,
  PROVIDER_STATUS_LABELS,
} from "./provider-status";

const CAIRO: [number, number] = [30.0444, 31.2357];

function createIcon(name: string, status: ProviderStatus, isStale: boolean) {
  const marker = document.createElement("span");
  marker.className = `block size-5 rounded-full border-2 border-white shadow ${PROVIDER_STATUS_COLORS[status]} ${isStale ? "opacity-60 ring-3 ring-amber-500" : ""}`;

  // textContent, not HTML, so a name can never inject markup into the map.
  const label = document.createElement("span");
  label.className = "sr-only";
  label.textContent = `${name}, ${PROVIDER_STATUS_LABELS[status]}${isStale ? ", location out of date" : ""}`;
  marker.append(label);

  return divIcon({ html: marker, className: "", iconSize: [20, 20] });
}

function ProviderMarker({
  provider,
  now,
}: {
  provider: Provider;
  now: number;
}) {
  const { name, status, location, locationUpdatedAt } = provider;
  const isStale = isLocationStale(provider, now);
  // Moving a marker is cheap, but a new icon rebuilds its element.
  const icon = useMemo(
    () => createIcon(name, status, isStale),
    [name, status, isStale],
  );

  return (
    <Marker position={location} icon={icon}>
      <Popup>
        <strong>{name}</strong>
        <br />
        {PROVIDER_STATUS_LABELS[status]}, updated{" "}
        {formatAge(locationUpdatedAt, now)}
      </Popup>
    </Marker>
  );
}

interface ProviderMapProps {
  providers: Provider[];
  now: number;
}

export default function ProviderMap({ providers, now }: ProviderMapProps) {
  return (
    <MapContainer
      center={CAIRO}
      zoom={11}
      scrollWheelZoom={false}
      className="isolate h-full w-full"
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {providers.map((provider) => (
        <ProviderMarker key={provider.id} provider={provider} now={now} />
      ))}
    </MapContainer>
  );
}
