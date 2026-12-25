import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Box, CheckCircle2, HeartHandshake, Sparkles } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import StatCard from "../../components/common/StatCard";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { ngoApi } from "../../api/ngoApi";
import { useSocket } from "../../context/SocketContext";

export default function NgoDashboard() {
  const { lastEvent } = useSocket();
  const [inventory, setInventory] = useState([]);
  const [matches, setMatches] = useState([]);
  const [donations, setDonations] = useState([]);
  const [ngo, setNgo] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [invRes, matchRes, donRes] = await Promise.all([
        ngoApi.getInventory(),
        ngoApi.getMatches(),
        ngoApi.getDonations(),
      ]);
      setInventory(invRes.inventory || []);
      setNgo(invRes.ngo);
      setMatches(matchRes.matches || []);
      setDonations(donRes.donations || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, lastEvent]);

  const totalUnits = inventory.reduce((sum, i) => sum + (i.quantity_available || 0), 0);
  const proposedMatches = matches.filter((m) => m.status === "proposed").length;
  const fulfilledMatches = matches.filter((m) => m.status === "fulfilled").length;

  const columns = [
    {
      key: "request_code",
      header: "Request",
      render: (m) => (
        <div>
          <span className="font-mono text-xs text-slate-500">{m.request?.request_code}</span>
          <p className="font-semibold text-slate-900">{m.request?.title || m.item_name}</p>
        </div>
      ),
    },
    {
      key: "matched_quantity",
      header: "Allocation",
      render: (m) => (
        <span className="text-xs font-semibold">
          {m.matched_quantity} {m.unit} ({m.distance_km} km)
        </span>
      ),
    },
    {
      key: "match_score",
      header: "Match Score",
      render: (m) => (
        <span className="font-mono text-xs font-bold text-sky-700">{m.match_score}%</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (m) => <StatusBadge status={m.status} />,
    },
  ];

  return (
    <DashboardLayout title="NGO Relief Portal">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          {ngo && ngo.verification_status !== "approved" && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900 text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  Organization Verification Status: {ngo.verification_status.toUpperCase()}
                </p>
                <p className="text-xs text-amber-800 mt-0.5">
                  You can prepare inventory and donations now. Once an Admin approves your
                  NGO, you can confirm Smart Resource Matches for active dispatch.
                </p>
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Available Stock Units"
              value={totalUnits}
              icon={Box}
              accent="sky"
            />
            <StatCard
              title="Proposed AI Matches"
              value={proposedMatches}
              icon={Sparkles}
              accent="amber"
            />
            <StatCard
              title="Fulfilled Distributions"
              value={fulfilledMatches}
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              title="Donations Logged"
              value={donations.length}
              icon={HeartHandshake}
              accent="indigo"
            />
          </div>

          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Recent AI Resource Matches</h3>
            <Link
              to="/ngo/distributions"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700"
            >
              Manage all matches
            </Link>
          </div>

          <DataTable
            columns={columns}
            data={matches.slice(0, 6)}
            emptyMessage="No resource matches proposed to your NGO yet."
          />
        </div>
      )}
    </DashboardLayout>
  );
}
