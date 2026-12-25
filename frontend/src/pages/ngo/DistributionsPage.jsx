import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, Truck, X } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { ngoApi } from "../../api/ngoApi";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { extractErrorMessage, formatDateTime } from "../../utils/formatters";

export default function DistributionsPage() {
  const { user } = useAuth();
  const { lastEvent, pushToast } = useSocket();
  const [matches, setMatches] = useState([]);
  const [ngoStatus, setNgoStatus] = useState(
    user?.ngo_profile?.verification_status || "pending"
  );
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadMatches = useCallback(async () => {
    try {
      const data = await ngoApi.getMatches();
      setMatches(data.matches || []);
      if (data.ngo_verification_status) {
        setNgoStatus(data.ngo_verification_status);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches, lastEvent]);

  const isApproved = ngoStatus === "approved";

  const handleConfirm = async (id) => {
    if (!isApproved) return;
    setBusyId(id);
    try {
      await ngoApi.confirmMatch(id);
      pushToast({
        title: "Allocation Confirmed",
        message: "Inventory reserved and volunteers notified for pickup.",
      });
      loadMatches();
    } catch (err) {
      pushToast({ title: "Cannot Confirm", message: extractErrorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (id) => {
    if (!isApproved) return;
    setBusyId(id);
    try {
      await ngoApi.cancelMatch(id);
      pushToast({ title: "Cancelled", message: "Match cancelled." });
      loadMatches();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout title="Resource Matches & Distributions">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-4">
          {!isApproved && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900 text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  Distribution Actions Locked (NGO Status: {ngoStatus.toUpperCase()})
                </p>
                <p className="text-xs text-amber-800 mt-0.5">
                  Only Admin-approved NGOs can confirm or decline resource distribution matches.
                </p>
              </div>
            </div>
          )}

          {matches.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No resource matches assigned to your NGO yet.
            </div>
          ) : (
            <div className="space-y-4">
              {matches.map((m) => (
                <div
                  key={m.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs text-slate-500">
                        {m.request?.request_code}
                      </span>
                      <StatusBadge status={m.status} />
                      <span className="font-mono text-xs font-bold text-sky-700">
                        AI Match: {m.match_score}%
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900">
                      {m.request?.title || m.item_name}
                    </h3>
                    <p className="text-xs text-slate-600">
                      Supply: <strong>{m.matched_quantity} {m.unit}</strong> of{" "}
                      <strong>{m.item_name}</strong> · Distance:{" "}
                      <strong>{m.distance_km} km</strong>
                    </p>
                    <p className="text-xs text-slate-500">
                      Destination: {m.request?.address} (Citizen: {m.request?.citizen_name}
                      {m.request?.citizen_phone ? ` · ${m.request.citizen_phone}` : ""})
                    </p>

                    {m.deliveries?.length > 0 && (
                      <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        {m.deliveries.map((deliv) => (
                          <div
                            key={deliv.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                              <Truck className="w-3.5 h-3.5 text-sky-600" />
                              Volunteer: {deliv.volunteer_name} ({deliv.volunteer_phone})
                            </span>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={deliv.status} />
                              <span className="text-[11px] text-slate-400">
                                {formatDateTime(deliv.updated_at || deliv.assigned_at)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {m.status === "proposed" && (
                      <>
                        <button
                          disabled={!isApproved || busyId === m.id}
                          onClick={() => handleConfirm(m.id)}
                          title={
                            isApproved
                              ? "Reserve stock for pickup"
                              : "Admin approval required"
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" /> Confirm & Reserve Stock
                        </button>
                        <button
                          disabled={!isApproved || busyId === m.id}
                          onClick={() => handleCancel(m.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold"
                        >
                          <X className="w-3.5 h-3.5" /> Decline
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
