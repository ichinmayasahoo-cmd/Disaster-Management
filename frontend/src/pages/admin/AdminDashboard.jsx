import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertOctagon, CheckCircle2, Clock, MapPin } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import StatCard from "../../components/common/StatCard";
import DataTable from "../../components/common/DataTable";
import PriorityBadge from "../../components/common/PriorityBadge";
import StatusBadge from "../../components/common/StatusBadge";
import DisasterMap from "../../components/maps/DisasterMap";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { adminApi } from "../../api/adminApi";
import { requestsApi } from "../../api/requestsApi";
import { zonesApi } from "../../api/zonesApi";
import { useSocket } from "../../context/SocketContext";

export default function AdminDashboard() {
  const { lastEvent } = useSocket();
  const [analytics, setAnalytics] = useState(null);
  const [requests, setRequests] = useState([]);
  const [mapData, setMapData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const [anaRes, reqRes, mapRes] = await Promise.all([
        adminApi.getAnalytics(),
        requestsApi.list(),
        zonesApi.getHeatmap(),
      ]);
      setAnalytics(anaRes);
      setRequests(reqRes.requests || []);
      setMapData(mapRes);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll, lastEvent]);

  const kpis = analytics?.kpis || {};

  const columns = [
    {
      key: "request_code",
      header: "Code",
      render: (r) => <span className="font-mono text-xs font-semibold">{r.request_code}</span>,
    },
    {
      key: "title",
      header: "Emergency",
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500">
            {r.citizen_name} · {r.people_affected} affected
          </p>
        </div>
      ),
    },
    {
      key: "priority",
      header: "AI Priority",
      render: (r) => <PriorityBadge tier={r.priority_tier} score={r.ai_priority_score} />,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <DashboardLayout title="Admin Command Center">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Critical Active"
              value={kpis.critical_active ?? 0}
              subtitle="High-risk requests"
              icon={AlertOctagon}
              accent="red"
            />
            <StatCard
              title="Pending Verification"
              value={kpis.pending_requests ?? 0}
              subtitle={`${kpis.pending_ngos ?? 0} NGOs awaiting approval`}
              icon={Clock}
              accent="amber"
            />
            <StatCard
              title="Active Disaster Zones"
              value={kpis.active_zones ?? 0}
              subtitle={`${kpis.active_volunteers ?? 0} active volunteers`}
              icon={MapPin}
              accent="sky"
            />
            <StatCard
              title="Fulfillment Rate"
              value={`${kpis.fulfillment_rate ?? 0}%`}
              subtitle={`Avg delivery: ${kpis.avg_delivery_hours ?? 0}h`}
              icon={CheckCircle2}
              accent="emerald"
            />
          </div>

          <div className="grid lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Live Disaster Situation Map
                </h3>
                <Link
                  to="/map"
                  className="text-xs font-semibold text-sky-600 hover:text-sky-700"
                >
                  Expand full map
                </Link>
              </div>
              {mapData && (
                <DisasterMap
                  zones={mapData.zones}
                  requests={mapData.requests}
                  ngos={mapData.ngos}
                  heatmapPoints={mapData.heatmap_points}
                  heightClass="h-[360px]"
                />
              )}
            </div>

            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Top AI-Prioritized Queue
                </h3>
                <Link
                  to="/admin/requests"
                  className="text-xs font-semibold text-sky-600 hover:text-sky-700"
                >
                  Open triage
                </Link>
              </div>
              <DataTable
                columns={columns}
                data={requests.slice(0, 5)}
                emptyMessage="No emergency requests recorded."
              />
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
