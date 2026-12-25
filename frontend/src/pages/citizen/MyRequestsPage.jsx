import { useCallback, useEffect, useState } from "react";
import { Edit2, Eye, XCircle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import DataTable from "../../components/common/DataTable";
import PriorityBadge from "../../components/common/PriorityBadge";
import StatusBadge from "../../components/common/StatusBadge";
import Modal from "../../components/common/Modal";
import LocationPicker from "../../components/maps/LocationPicker";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { requestsApi } from "../../api/requestsApi";
import { useSocket } from "../../context/SocketContext";
import { RESOURCE_CATEGORIES, URGENCY_LEVELS } from "../../utils/constants";
import { extractErrorMessage, formatDateTime } from "../../utils/formatters";

export default function MyRequestsPage() {
  const { lastEvent, pushToast } = useSocket();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const [editingReq, setEditingReq] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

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

  const handleCancel = async (id) => {
    try {
      await requestsApi.cancel(id);
      pushToast({ title: "Request Cancelled", message: "Your request was cancelled." });
      loadRequests();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const openEdit = (r) => {
    setEditingReq(r);
    setEditForm({
      title: r.title,
      description: r.description || "",
      category: r.category,
      item_details: r.item_details,
      quantity_requested: r.quantity_requested,
      unit: r.unit,
      people_affected: r.people_affected,
      children_count: r.children_count,
      elderly_count: r.elderly_count,
      has_medical_emergency: Boolean(r.has_medical_emergency),
      reported_urgency: r.reported_urgency,
      address: r.address,
      latitude: r.latitude,
      longitude: r.longitude,
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingReq || !editForm) return;
    if (Number(editForm.children_count) + Number(editForm.elderly_count) > Number(editForm.people_affected)) {
      pushToast({
        title: "Validation Error",
        message: "Children + Elderly count cannot exceed total people affected.",
      });
      return;
    }
    setSavingEdit(true);
    try {
      const res = await requestsApi.update(editingReq.id, {
        ...editForm,
        quantity_requested: Number(editForm.quantity_requested),
        people_affected: Number(editForm.people_affected),
        children_count: Number(editForm.children_count),
        elderly_count: Number(editForm.elderly_count),
      });
      pushToast({
        title: "Request Updated",
        message: `AI Priority recalculated: ${res.request.ai_priority_score}/100 (${res.request.priority_tier}).`,
      });
      setEditingReq(null);
      setEditForm(null);
      loadRequests();
    } catch (err) {
      pushToast({ title: "Update Failed", message: extractErrorMessage(err) });
    } finally {
      setSavingEdit(false);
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
      header: "Details",
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500 capitalize">
            {r.category} · {r.quantity_requested} {r.unit} · {r.people_affected} people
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
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelected(r)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Eye className="w-3.5 h-3.5" /> Track
          </button>
          {r.status === "pending" && (
            <>
              <button
                onClick={() => openEdit(r)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sky-200 text-xs font-semibold text-sky-700 hover:bg-sky-50"
              >
                <Edit2 className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                onClick={() => handleCancel(r.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                <XCircle className="w-3.5 h-3.5" /> Cancel
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout title="My Emergency Requests">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">Filter Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="matched">Matched</option>
              <option value="assigned">Assigned</option>
              <option value="in_transit">In Transit</option>
              <option value="delivered">Delivered</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <DataTable
            columns={columns}
            data={requests}
            emptyMessage="No emergency requests matching this filter."
          />
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Request Tracking — ${selected?.request_code || ""}`}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <StatusBadge status={selected.status} />
              <PriorityBadge
                tier={selected.priority_tier}
                score={selected.ai_priority_score}
              />
            </div>
            <div>
              <p className="font-bold text-slate-900">{selected.title}</p>
              <p className="text-xs text-slate-500 mt-1">{selected.address}</p>
            </div>
            {selected.rejection_reason && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                <strong>Rejection Reason:</strong> {selected.rejection_reason}
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                AI Score Breakdown
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <span>Medical: {selected.ai_score_breakdown?.medical_emergency_pts ?? 0}</span>
                <span>Vulnerability: {selected.ai_score_breakdown?.vulnerability_pts ?? 0}</span>
                <span>Urgency/Cat: {selected.ai_score_breakdown?.urgency_and_category_pts ?? 0}</span>
                <span>Scale: {selected.ai_score_breakdown?.scale_of_impact_pts ?? 0}</span>
                <span>Zone Boost: {selected.ai_score_breakdown?.disaster_zone_pts ?? 0}</span>
                <span>Total: {selected.ai_priority_score}/100</span>
              </div>
            </div>

            {selected.matches?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Matched NGO Supplies
                </p>
                {selected.matches.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl border border-slate-200 text-xs flex justify-between"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{m.ngo_name}</p>
                      <p className="text-slate-500">
                        {m.matched_quantity} {m.unit} of {m.item_name} ({m.distance_km} km)
                      </p>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>
                ))}
              </div>
            )}

            {selected.deliveries?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Volunteer Dispatch
                </p>
                {selected.deliveries.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-xl border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-slate-900">
                        {d.volunteer_name} ({d.volunteer_phone})
                      </span>
                      <StatusBadge status={d.status} />
                    </div>
                    <p className="text-slate-500">
                      Assigned: {formatDateTime(d.assigned_at)}
                      {d.delivered_at ? ` · Delivered: ${formatDateTime(d.delivered_at)}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(editingReq && editForm)}
        onClose={() => {
          setEditingReq(null);
          setEditForm(null);
        }}
        title={`Edit Pending Request — ${editingReq?.request_code || ""}`}
        maxWidth="max-w-2xl"
      >
        {editForm && (
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Emergency Title *
              </label>
              <input
                type="text"
                required
                value={editForm.title}
                onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Category
                </label>
                <select
                  value={editForm.category}
                  onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {RESOURCE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Reported Urgency
                </label>
                <select
                  value={editForm.reported_urgency}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, reported_urgency: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {URGENCY_LEVELS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Item Details *
                </label>
                <input
                  type="text"
                  required
                  value={editForm.item_details}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, item_details: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Quantity *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editForm.quantity_requested}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, quantity_requested: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Unit *
                </label>
                <input
                  type="text"
                  required
                  value={editForm.unit}
                  onChange={(e) => setEditForm((p) => ({ ...p, unit: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  People Affected *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editForm.people_affected}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, people_affected: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Children
                </label>
                <input
                  type="number"
                  min={0}
                  value={editForm.children_count}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, children_count: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Elderly
                </label>
                <input
                  type="number"
                  min={0}
                  value={editForm.elderly_count}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, elderly_count: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-xl p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={editForm.has_medical_emergency}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, has_medical_emergency: e.target.checked }))
                }
                className="rounded border-red-300 text-red-600"
              />
              <span>Contains Critical Medical Emergency</span>
            </label>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Address *
              </label>
              <input
                type="text"
                required
                value={editForm.address}
                onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <LocationPicker
              lat={editForm.latitude}
              lng={editForm.longitude}
              onChange={(lat, lng) =>
                setEditForm((p) => ({ ...p, latitude: lat, longitude: lng }))
              }
              heightClass="h-44"
            />

            <button
              type="submit"
              disabled={savingEdit}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {savingEdit ? "Saving & Recalculating AI Score..." : "Save Request Changes"}
            </button>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
}
