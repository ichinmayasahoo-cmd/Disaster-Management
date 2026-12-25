import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, PlusCircle, ShieldAlert, Truck } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import StatCard from "../../components/common/StatCard";
import DataTable from "../../components/common/DataTable";
import PriorityBadge from "../../components/common/PriorityBadge";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { requestsApi } from "../../api/requestsApi";
import { useSocket } from "../../context/SocketContext";
import { formatDateTime } from "../../utils/formatters";

export default function CitizenDashboard() {
  const { lastEvent } = useSocket();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const data = await requestsApi.list();
      setRequests(data.requests || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, lastEvent]);

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const activeDispatch = requests.filter((r) =>
    ["verified", "matched", "assigned", "in_transit"].includes(r.status)
  ).length;
  const deliveredCount = requests.filter((r) => r.status === "delivered").length;

  const columns = [
    {
      key: "request_code",
      header: "Code",
      render: (r) => <span className="font-mono text-xs font-semibold">{r.request_code}</span>,
    },
    {
      key: "title",
      header: "Request",
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500 capitalize">
            {r.category} · {r.quantity_requested} {r.unit}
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
    {
      key: "created_at",
      header: "Submitted",
      render: (r) => <span className="text-xs text-slate-500">{formatDateTime(r.created_at)}</span>,
    },
  ];

  return (
    <DashboardLayout title="Citizen Dashboard">
      <div className="space-y-6">
        <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-display font-bold">Need Emergency Relief Supplies?</h2>
            <p className="text-sm text-slate-300 mt-1">
              Submit your location and requirements. Our AI engine prioritizes urgent
              medical, child, and elderly needs automatically.
            </p>
          </div>
          <Link
            to="/citizen/new-request"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm shrink-0 transition-colors"
          >
            <PlusCircle className="w-4 h-4" /> Create Emergency Request
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Requests"
            value={requests.length}
            icon={ShieldAlert}
            accent="sky"
          />
          <StatCard
            title="Pending Verification"
            value={pendingCount}
            icon={Clock}
            accent="amber"
          />
          <StatCard
            title="Active Dispatch"
            value={activeDispatch}
            icon={Truck}
            accent="indigo"
          />
          <StatCard
            title="Delivered"
            value={deliveredCount}
            icon={CheckCircle2}
            accent="emerald"
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Recent Requests</h3>
            <Link
              to="/citizen/requests"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700"
            >
              View all requests
            </Link>
          </div>
          {loading ? (
            <LoadingSpinner />
          ) : (
            <DataTable
              columns={columns}
              data={requests.slice(0, 6)}
              emptyMessage="You have not submitted any emergency requests yet."
            />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
