import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Compass, PackageCheck, Truck } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import StatCard from "../../components/common/StatCard";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { volunteerApi } from "../../api/volunteerApi";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { extractErrorMessage, formatDateTime } from "../../utils/formatters";

export default function VolunteerDashboard() {
  const { user, refreshProfile } = useAuth();
  const { lastEvent, pushToast } = useSocket();
  const [nearby, setNearby] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [nRes, dRes] = await Promise.all([
        volunteerApi.getNearbyRequests({ ignore_radius: "true" }),
        volunteerApi.getMyDeliveries(),
      ]);
      setNearby(nRes.requests || []);
      setDeliveries(dRes.deliveries || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, lastEvent]);

  const handleAvailability = async (status) => {
    try {
      await volunteerApi.updateAvailability(status);
      await refreshProfile();
      pushToast({ title: "Status Updated", message: `You are now ${status}.` });
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const activeCount = deliveries.filter((d) =>
    ["assigned", "picked_up", "in_transit"].includes(d.status)
  ).length;
  const completedCount = deliveries.filter((d) => d.status === "delivered").length;
  const currentAvail = user?.volunteer_profile?.availability_status || "available";

  const columns = [
    {
      key: "request_code",
      header: "Request",
      render: (d) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-500">{d.request_code}</p>
          <p className="font-semibold text-slate-900">{d.request_title}</p>
        </div>
      ),
    },
    {
      key: "dropoff_address",
      header: "Destination",
      render: (d) => <span className="text-xs text-slate-600">{d.dropoff_address}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: "assigned_at",
      header: "Assigned",
      render: (d) => <span className="text-xs text-slate-500">{formatDateTime(d.assigned_at)}</span>,
    },
  ];

  return (
    <DashboardLayout title="Volunteer Command">
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Welcome, {user?.full_name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Vehicle: {user?.volunteer_profile?.vehicle_type || "Standard"} · Radius:{" "}
              {user?.volunteer_profile?.service_radius_km || 20} km
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Availability:</span>
            {["available", "busy", "offline"].map((st) => (
              <button
                key={st}
                onClick={() => handleAvailability(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border transition-colors ${
                  currentAvail === st
                    ? "bg-sky-600 text-white border-sky-600"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Open Nearby Needs"
            value={nearby.length}
            icon={Compass}
            accent="sky"
          />
          <StatCard
            title="Active Deliveries"
            value={activeCount}
            icon={Truck}
            accent="amber"
          />
          <StatCard
            title="Completed Here"
            value={completedCount}
            icon={CheckCircle2}
            accent="emerald"
          />
          <StatCard
            title="Total Lifetime"
            value={user?.volunteer_profile?.completed_deliveries ?? completedCount}
            icon={PackageCheck}
            accent="indigo"
          />
        </div>

        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Recent Delivery Assignments</h3>
          <div className="flex gap-3">
            <Link
              to="/volunteer/nearby"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700"
            >
              Browse Nearby Requests
            </Link>
            <Link
              to="/volunteer/deliveries"
              className="text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Manage Deliveries
            </Link>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <DataTable
            columns={columns}
            data={deliveries.slice(0, 6)}
            emptyMessage="No delivery assignments yet. Check Nearby Requests to accept one."
          />
        )}
      </div>
    </DashboardLayout>
  );
}
