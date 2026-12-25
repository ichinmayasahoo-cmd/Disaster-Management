import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import DisasterMap from "../../components/maps/DisasterMap";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { zonesApi } from "../../api/zonesApi";
import { useSocket } from "../../context/SocketContext";
import { DISASTER_TYPES, RESOURCE_CATEGORIES, URGENCY_LEVELS } from "../../utils/constants";
import { searchPlaceNominatim } from "../../utils/geocode";

export default function DisasterMapPage() {
  const { lastEvent, pushToast } = useSocket();
  const [mapData, setMapData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [layers, setLayers] = useState({
    heatmap: true,
    zones: true,
    requests: true,
    ngos: true,
  });

  const [priorityFilter, setPriorityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [disasterTypeFilter, setDisasterTypeFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [focusCenter, setFocusCenter] = useState(null);

  const loadMapData = useCallback(async () => {
    try {
      const data = await zonesApi.getHeatmap();
      setMapData(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMapData();
  }, [loadMapData, lastEvent]);

  const handlePlaceSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const results = await searchPlaceNominatim(searchQuery);
      if (results.length === 0) {
        pushToast({ title: "Not Found", message: "No matching location found." });
      } else {
        setFocusCenter({
          lat: results[0].lat,
          lng: results[0].lng,
          zoom: 13,
          ts: Date.now(),
        });
      }
    } catch (err) {
      pushToast({ title: "Search Error", message: err.message });
    } finally {
      setSearching(false);
    }
  };

  const filteredRequests = useMemo(() => {
    if (!mapData?.requests) return [];
    return mapData.requests.filter((r) => {
      if (priorityFilter && r.priority_tier !== priorityFilter) return false;
      if (categoryFilter && r.category !== categoryFilter) return false;
      return true;
    });
  }, [mapData, priorityFilter, categoryFilter]);

  const filteredZones = useMemo(() => {
    if (!mapData?.zones) return [];
    return mapData.zones.filter((z) => {
      if (priorityFilter && z.severity !== priorityFilter) return false;
      if (disasterTypeFilter && z.disaster_type !== disasterTypeFilter) return false;
      return true;
    });
  }, [mapData, priorityFilter, disasterTypeFilter]);

  const filteredHeatmapPoints = useMemo(() => {
    return filteredRequests.map((r) => [
      r.latitude,
      r.longitude,
      Math.min(1.0, Math.max(0.2, (r.ai_priority_score || 30) / 100.0)),
    ]);
  }, [filteredRequests]);

  return (
    <DashboardLayout title="Live Disaster Heatmap">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <form onSubmit={handlePlaceSearch} className="flex items-center gap-2 flex-1 min-w-[240px] max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search city, ward, or landmark..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
              >
                {searching ? "..." : "Locate"}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="">All Priorities</option>
                {URGENCY_LEVELS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label} Priority
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="">All Resource Types</option>
                {RESOURCE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                value={disasterTypeFilter}
                onChange={(e) => setDisasterTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="">All Disaster Types</option>
                {DISASTER_TYPES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>

              <button
                onClick={loadMapData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
              {[
                { key: "heatmap", label: "Density Heatmap" },
                { key: "zones", label: "Disaster Zones" },
                { key: "requests", label: "Emergency Requests (!)" },
                { key: "ngos", label: "NGO Hubs (N)" },
              ].map((item) => (
                <label key={item.key} className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={layers[item.key]}
                    onChange={(e) =>
                      setLayers((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
            <span className="text-[11px] text-slate-500">
              Showing {filteredRequests.length} active requests · {filteredZones.length} zones
            </span>
          </div>
        </div>

        {loading || !mapData ? (
          <LoadingSpinner label="Loading geospatial disaster layers..." />
        ) : (
          <DisasterMap
            zones={filteredZones}
            requests={filteredRequests}
            ngos={mapData.ngos}
            heatmapPoints={filteredHeatmapPoints}
            showHeatmap={layers.heatmap}
            showZones={layers.zones}
            showRequests={layers.requests}
            showNgos={layers.ngos}
            focusCenter={focusCenter}
            heightClass="h-[600px]"
          />
        )}
      </div>
    </DashboardLayout>
  );
}
