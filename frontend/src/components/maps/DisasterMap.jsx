import { useEffect } from "react";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import HeatmapLayer from "./HeatmapLayer";
import { DEFAULT_MAP_CENTER } from "../../utils/constants";

function MapFocusController({ focusCenter }) {
  const map = useMap();
  useEffect(() => {
    if (focusCenter && focusCenter.lat != null && focusCenter.lng != null) {
      map.setView([focusCenter.lat, focusCenter.lng], focusCenter.zoom || 13, {
        animate: true,
      });
    }
  }, [focusCenter, map]);
  return null;
}

function createPinIcon(colorHex, label = "") {
  return L.divIcon({
    className: "custom-disaster-pin",
    html: `<div style="background:${colorHex};width:26px;height:26px;border-radius:9999px;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.4);display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:700;">${label}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  });
}

const TIER_PIN_COLORS = {
  critical: "#dc2626",
  high: "#d97706",
  medium: "#0284c7",
  low: "#475569",
};

const ZONE_COLORS = {
  critical: "#dc2626",
  high: "#ea580c",
  medium: "#d97706",
  low: "#0284c7",
};

export default function DisasterMap({
  zones = [],
  requests = [],
  ngos = [],
  heatmapPoints = [],
  showHeatmap = true,
  showZones = true,
  showRequests = true,
  showNgos = true,
  center = DEFAULT_MAP_CENTER,
  focusCenter = null,
  zoom = 11,
  heightClass = "h-[480px]",
}) {
  const mapCenter =
    requests.length > 0
      ? [requests[0].latitude, requests[0].longitude]
      : zones.length > 0
      ? [zones[0].center_lat, zones[0].center_lng]
      : center;

  return (
    <div className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 shadow-sm`}>
      <MapContainer center={mapCenter} zoom={zoom} className="w-full h-full">
        <MapFocusController focusCenter={focusCenter} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <HeatmapLayer points={heatmapPoints} visible={showHeatmap} />

        {showZones &&
          zones.map((z) => {
            const color = ZONE_COLORS[z.severity] || "#dc2626";
            return (
              <Circle
                key={`zone-${z.id}`}
                center={[z.center_lat, z.center_lng]}
                radius={(z.radius_km || 5) * 1000}
                pathOptions={{
                  color,
                  fillColor: color,
                  fillOpacity: 0.14,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-slate-900">{z.name}</p>
                    <p className="capitalize text-slate-600">
                      Type: <strong>{z.disaster_type}</strong> · Severity:{" "}
                      <strong className="uppercase">{z.severity}</strong>
                    </p>
                    <p className="text-slate-500">Radius: {z.radius_km} km</p>
                    {z.description && <p className="text-slate-600">{z.description}</p>}
                  </div>
                </Popup>
              </Circle>
            );
          })}

        {showRequests &&
          requests.map((r) => (
            <Marker
              key={`req-${r.id}`}
              position={[r.latitude, r.longitude]}
              icon={createPinIcon(TIER_PIN_COLORS[r.priority_tier] || "#0284c7", "!")}
            >
              <Popup>
                <div className="text-xs space-y-1 min-w-[180px]">
                  <p className="font-mono text-[11px] text-slate-500">{r.request_code}</p>
                  <p className="font-bold text-slate-900">{r.title}</p>
                  <p className="capitalize text-slate-600">
                    Category: <strong>{r.category}</strong> · Status:{" "}
                    <strong>{r.status.replace("_", " ")}</strong>
                  </p>
                  <p className="text-slate-700">
                    AI Priority: <strong>{r.ai_priority_score}/100</strong> ({r.priority_tier})
                  </p>
                  <p className="text-slate-500">People Affected: {r.people_affected}</p>
                  <p className="text-slate-500">{r.address}</p>
                </div>
              </Popup>
            </Marker>
          ))}

        {showNgos &&
          ngos.map((ngo) => (
            <Marker
              key={`ngo-${ngo.id}`}
              position={[ngo.latitude, ngo.longitude]}
              icon={createPinIcon("#059669", "N")}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-emerald-700">NGO Relief Hub</p>
                  <p className="font-semibold text-slate-900">{ngo.organization_name}</p>
                  <p className="text-slate-500">{ngo.warehouse_address}</p>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
}
