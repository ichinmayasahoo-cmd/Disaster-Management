import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, RefreshCw, Sparkles, XCircle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import DataTable from "../../components/common/DataTable";
import PriorityBadge from "../../components/common/PriorityBadge";
import StatusBadge from "../../components/common/StatusBadge";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { requestsApi } from "../../api/requestsApi";
import { adminApi } from "../../api/adminApi";
import { useSocket } from "../../context/SocketContext";
import { extractErrorMessage } from "../../utils/formatters";

export default function RequestTriagePage() {
  const { lastEvent, pushToast } = useSocket();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [detailModal, setDetailModal] = useState(null);
  const [matchModal, setMatchModal] = useState({ open: false, req: null, candidates: [] });
  const [rejectModal, setRejectModal] = useState({ open: false, req: null, reason: "" });

  const loadRequests = useCallback(async () => {
    try {
      const data = await requestsApi.list(statusFilter ? { status: statusFilter } : {});
      setRequests(data.requests || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests, lastEvent]);

  const handleVerify = async (reqId) => {
    try {
      const res = await adminApi.verifyRequest(reqId, { action: "verify", auto_match: true });
      pushToast({
        title: "Request Verified",
        message: res.proposed_match
          ? `AI matched with ${res.proposed_match.ngo_name} (${res.proposed_match.match_score}%).`
          : "Request verified and open for volunteers.",
      });
      loadRequests();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    try {
      await adminApi.verifyRequest(rejectModal.req.id, {
        action: "reject",
        rejection_reason: rejectModal.reason,
      });
      pushToast({ title: "Request Rejected", message: "Citizen has been notified." });
      setRejectModal({ open: false, req: null, reason: "" });
      loadRequests();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const openMatchModal = async (req) => {
    try {
      const res = await adminApi.getMatchCandidates(req.id);
      setMatchModal({ open: true, req, candidates: res.candidates || [] });
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const proposeManualMatch = async (candidate) => {
    try {
      await adminApi.createManualMatch(matchModal.req.id, {
        inventory_id: candidate.inventory_id,
        matched_quantity: candidate.matched_quantity,
        match_score: candidate.match_score,
      });
      pushToast({
        title: "Match Proposed",
        message: `Sent match proposal to ${candidate.ngo_name}.`,
      });
      setMatchModal({ open: false, req: null, candidates: [] });
      loadRequests();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const handleRecalculatePriorities = async () => {
    try {
      const res = await adminApi.recalculatePriorities();
      pushToast({ title: "AI Priorities Refreshed", message: res.message });
      loadRequests();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const columns = [
    {
      key: "request_code",
      header: "Code",
      render: (r) => <span className="font-mono text-xs font-semibold">{r.request_code}</span>,
    },
    {
      key: "title",
      header: "Request Details",
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500 capitalize">
            {r.category}: {r.quantity_requested} {r.unit} · {r.people_affected} affected (
            {r.children_count} kids, {r.elderly_count} elderly)
          </p>
          <p className="text-[11px] text-slate-400">{r.address}</p>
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
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setDetailModal(r)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
          >
            <Eye className="w-3.5 h-3.5" /> Details
          </button>
          {r.status === "pending" && (
            <>
              <button
                onClick={() => handleVerify(r.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Verify & Match
              </button>
              <button
                onClick={() => setRejectModal({ open: true, req: r, reason: "" })}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
            </>
          )}
          {["verified", "matched"].includes(r.status) && (
            <button
              onClick={() => openMatchModal(r)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" /> Smart Match
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout title="Emergency Request Triage">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-600">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="">All</option>
              <option value="pending">Pending Verification</option>
              <option value="verified">Verified</option>
              <option value="matched">Matched</option>
              <option value="assigned">Assigned</option>
              <option value="in_transit">In Transit</option>
              <option value="delivered">Delivered</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <button
            onClick={handleRecalculatePriorities}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh AI Aging Scores
          </button>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <DataTable
            columns={columns}
            data={requests}
            emptyMessage="No emergency requests match this filter."
          />
        )}
      </div>

      {/* Smart Match Modal */}
      <Modal
        open={matchModal.open}
        onClose={() => setMatchModal({ open: false, req: null, candidates: [] })}
        title={`Smart Resource Matches — ${matchModal.req?.request_code || ""}`}
        maxWidth="max-w-2xl"
      >
        {matchModal.candidates.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            No approved NGOs currently hold matching available inventory for this category.
          </p>
        ) : (
          <div className="space-y-3">
            {matchModal.candidates.map((c) => (
              <div
                key={c.inventory_id}
                className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{c.ngo_name}</span>
                    <span className="font-mono px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-bold">
                      {c.match_score}% Match
                    </span>
                  </div>
                  <p className="text-slate-600">
                    {c.item_name} — Available: <strong>{c.quantity_available} {c.unit}</strong>{" "}
                    (Will allocate {c.matched_quantity} · {c.coverage_percent}% coverage)
                  </p>
                  <p className="text-slate-500">
                    {c.warehouse_address} · <strong>{c.distance_km} km</strong> away
                  </p>
                </div>
                <button
                  onClick={() => proposeManualMatch(c)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0"
                >
                  Propose Match
                </button>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal
        open={rejectModal.open}
        onClose={() => setRejectModal({ open: false, req: null, reason: "" })}
        title={`Reject Request — ${rejectModal.req?.request_code || ""}`}
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Rejection Reason *
            </label>
            <textarea
              required
              rows={3}
              value={rejectModal.reason}
              onChange={(e) => setRejectModal((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Explain why this request was rejected (e.g., duplicate submission, invalid location)."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold"
          >
            Confirm Rejection
          </button>
        </form>
      </Modal>

      {/* Request & AI Score Details Modal */}
      <Modal
        open={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        title={`Request Details — ${detailModal?.request_code || ""}`}
      >
        {detailModal && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <StatusBadge status={detailModal.status} />
              <PriorityBadge
                tier={detailModal.priority_tier}
                score={detailModal.ai_priority_score}
              />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{detailModal.title}</p>
              <p className="text-slate-600 mt-1">{detailModal.description || "No extra notes."}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span>Citizen: <strong>{detailModal.citizen_name}</strong></span>
              <span>Phone: <strong>{detailModal.citizen_phone}</strong></span>
              <span>Item: <strong>{detailModal.item_details}</strong></span>
              <span>Zone: <strong>{detailModal.zone_name || "Outside Active Zone"}</strong></span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-slate-600">
                AI Score Breakdown
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <span>Medical: {detailModal.ai_score_breakdown?.medical_emergency_pts ?? 0}</span>
                <span>Vulnerability: {detailModal.ai_score_breakdown?.vulnerability_pts ?? 0}</span>
                <span>Urgency/Cat: {detailModal.ai_score_breakdown?.urgency_and_category_pts ?? 0}</span>
                <span>Scale: {detailModal.ai_score_breakdown?.scale_of_impact_pts ?? 0}</span>
                <span>Zone Boost: {detailModal.ai_score_breakdown?.disaster_zone_pts ?? 0}</span>
                <span>Aging Boost: {detailModal.ai_score_breakdown?.aging_escalation_pts ?? 0}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
