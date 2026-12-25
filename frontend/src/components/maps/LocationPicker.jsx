import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, Search } from "lucide-react";
import { DEFAULT_MAP_CENTER } from "../../utils/constants";
import { searchPlaceNominatim } from "../../utils/geocode";

const pickerIcon = L.divIcon({
  className: "picker-pin",
  html: `<div style="background:#0284c7;width:24px;height:24px;border-radius:9999px;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function ClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

function RecenterView({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat !== "" && lng !== "" && lat !== null && lng !== null && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng))) {
      map.setView([Number(lat), Number(lng)], Math.max(map.getZoom(), 13), {
        animate: true,
      });
    }
  }, [lat, lng, map]);
  return null;
}

export default function LocationPicker({ lat, lng, onChange, heightClass = "h-64" }) {
  const hasPoint =
    lat !== "" &&
    lng !== "" &&
    lat !== null &&
    lng !== null &&
    !Number.isNaN(Number(lat)) &&
    !Number.isNaN(Number(lng));
  const center = hasPoint ? [Number(lat), Number(lng)] : DEFAULT_MAP_CENTER;

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [geoMessage, setGeoMessage] = useState("");

  const handleUseGPS = () => {
    setGeoMessage("");
    if (!navigator.geolocation) {
      setGeoMessage("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange(
          Number(pos.coords.latitude.toFixed(6)),
          Number(pos.coords.longitude.toFixed(6))
        );
      },
      () => {
        setGeoMessage("Location permission denied. Search or click on map instead.");
      }
    );
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setGeoMessage("");
    setSearching(true);
    try {
      const results = await searchPlaceNominatim(searchQuery);
      setSuggestions(results);
      if (results.length === 0) {
        setGeoMessage("No matching places found.");
      } else {
        onChange(results[0].lat, results[0].lng);
      }
    } catch (err) {
      setGeoMessage(err.message || "Search failed.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-500">
          Search a place, use GPS, or click on the map to pin location
        </span>
        <button
          type="button"
          onClick={handleUseGPS}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:text-sky-700"
        >
          <Crosshair className="w-3.5 h-3.5" /> Use GPS Location
        </button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSearch();
              }
            }}
            placeholder="Search area, street, or city (OpenStreetMap)..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
        >
          {searching ? "..." : "Find"}
        </button>
      </div>

      {suggestions.length > 1 && (
        <div className="max-h-28 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100 text-xs">
          {suggestions.map((s, i) => (
            <button
              key={`${s.lat}-${s.lng}-${i}`}
              type="button"
              onClick={() => {
                onChange(s.lat, s.lng);
                setSuggestions([]);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-sky-50 truncate"
            >
              {s.display_name}
            </button>
          ))}
        </div>
      )}

      {geoMessage && <p className="text-[11px] text-amber-700">{geoMessage}</p>}

      <div className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200`}>
        <MapContainer center={center} zoom={12} className="w-full h-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onSelect={onChange} />
          <RecenterView lat={hasPoint ? lat : null} lng={hasPoint ? lng : null} />
          {hasPoint && <Marker position={[Number(lat), Number(lng)]} icon={pickerIcon} />}
        </MapContainer>
      </div>
    </div>
  );
}
