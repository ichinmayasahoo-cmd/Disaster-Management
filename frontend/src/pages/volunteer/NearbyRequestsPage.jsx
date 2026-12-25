import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Crosshair, MapPin, PackageCheck, Search } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import PriorityBadge from "../../components/common/PriorityBadge";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { volunteerApi } from "../../api/volunteerApi";
import { RESOURCE_CATEGORIES } from "../../utils/constants";
import { useSocket } from "../../context/SocketContext";
import { extractErrorMessage } from "../../utils/formatters";
import { searchPlaceNominatim } from "../../utils/geocode";

export default function NearbyRequestsPage() {
  const { lastEvent, pushToast } = useSocket();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("");
  const [ignoreRadius, setIgnoreRadius] = useState(true);
  const [radiusKm, setRadiusKm] = useState(25);
  const [originCoords, setOriginCoords] = useState({ lat: "", lng: "", label: "" });
  const [placeQuery, setPlaceQuery] = useState("");
  const [acceptingId, setAcceptingId] = useState(null);

  const loadNearby = useCallback(async () => {
    try {
      const params = {
        category: category || undefined,
        ignore_radius: ignoreRadius ? "true" : "false",
        radius_km: ignoreRadius ? undefined : radiusKm,
      };
      if (originCoords.lat !== "" && originCoords.lng !== "") {
        params.lat = originCoords.lat;
        params.lng = originCoords.lng;
      }
      const data = await volunteerApi.getNearbyRequests(params);
      setRequests(data.requests || []);
    } finally {
      setLoading(false);
    }
  }, [category, ignoreRadius, radiusKm, originCoords]);

  useEffect(() => {
    loadNearby();
  }, [loadNearby, lastEvent]);

  const handleUseGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOriginCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          label: "Current GPS",
        });
        setIgnoreRadius(false);
      },
      () => {
        pushToast({ title: "GPS Unavailable", message: "Could not read browser location." });
      }
    );
  };

  const handlePlaceSearch = async (e) => {
    e.preventDefault();
    if (!placeQuery.trim()) return;
    try {
      const results = await searchPlaceNominatim(placeQuery);
      if (results.length > 0) {
        setOriginCoords({
          lat: results[0].lat,
          lng: results[0].lng,
          label: results[0].display_name.split(",")[0],
        });
        setIgnoreRadius(false);
      } else {
        pushToast({ title: "Not Found", message: "No matching area found." });
      }
    } catch (err) {
      pushToast({ title: "Error", message: err.message });
    }
  };

  const handleAccept = async (reqId) => {
    setAcceptingId(reqId);
    try {
      await volunteerApi.acceptDelivery({ request_id: reqId });
      pushToast({
        title: "Assignment Accepted",
        message: "Delivery assigned to you. Coordinate pickup and update progress.",
      });
      navigate("/volunteer/deliveries");
    } catch (err) {
      pushToast({ title: "Cannot Accept", message: extractErrorMessage(err) });
      loadNearby();
    } finally {
      setAcceptingId(null);
    }
  };

  return (
    <DashboardLayout title="Nearby Emergency Requests">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <form onSubmit={handlePlaceSearch} className="flex items-center gap-2 flex-1 min-w-[220px] max-w-md">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  placeholder="Search origin area or city..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                Locate
              </button>
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sky-200 text-sky-700 hover:bg-sky-50 text-xs font-semibold"
              >
                <Crosshair className="w-3.5 h-3.5" /> GPS
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="">All Categories</option>
                {RESOURCE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>

              {!ignoreRadius && (
                <div className="flex items-center gap-1.5 text-xs">
                  <label className="text-slate-600 font-medium">Radius (km):</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value) || 25)}
                    className="w-16 px-2 py-1 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ignoreRadius}
                  onChange={(e) => setIgnoreRadius(e.target.checked)}
                  className="rounded border-slate-300 text-sky-600"
                />
                <span>Show all distances</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>
              {originCoords.label
                ? `Measuring from: ${originCoords.label} (${originCoords.lat}, ${originCoords.lng})`
                : "Measuring from your registered profile location"}
            </span>
            <span>Sorted by AI Priority Score & Proximity</span>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No unassigned verified requests available within this filter.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {requests.map((r) => {
              const confirmedMatch = r.matches?.find((m) => m.status === "confirmed");
              return (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs text-slate-500">
                          {r.request_code}
                        </span>
                        <h3 className="font-bold text-slate-900 mt-0.5">{r.title}</h3>
                      </div>
                      <PriorityBadge tier={r.priority_tier} score={r.ai_priority_score} />
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs">
                      <StatusBadge status={r.status} />
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium capitalize">
                        {r.category}: {r.quantity_requested} {r.unit}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                        {r.people_affected} affected
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>
                        {r.address}
                        {r.distance_km !== null && (
                          <strong className="text-sky-700 ml-1">
                            ({r.distance_km} km away)
                          </strong>
                        )}
                      </span>
                    </p>

                    {confirmedMatch && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                        <p className="font-bold">Confirmed Pickup Hub:</p>
                        <p>
                          {confirmedMatch.ngo_name} — {confirmedMatch.warehouse_address}
                        </p>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleAccept(r.id)}
                    disabled={acceptingId === r.id}
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {acceptingId === r.id ? (
                      "Assigning..."
                    ) : (
                      <>
                        <PackageCheck className="w-4 h-4" /> Accept Delivery Assignment
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
