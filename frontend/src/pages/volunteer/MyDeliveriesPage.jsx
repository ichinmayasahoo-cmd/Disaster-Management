import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Crosshair, Package, Truck } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import StatusBadge from "../../components/common/StatusBadge";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { volunteerApi } from "../../api/volunteerApi";
import { useSocket } from "../../context/SocketContext";
import { extractErrorMessage, formatDateTime } from "../../utils/formatters";

export default function MyDeliveriesPage() {
  const { lastEvent, pushToast } = useSocket();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [noteModal, setNoteModal] = useState({
    open: false,
    delivery: null,
    targetStatus: "",
    notes: "",
    lat: "",
    lng: "",
  });

  const loadDeliveries = useCallback(async () => {
    try {
      const data = await volunteerApi.getMyDeliveries();
      setDeliveries(data.deliveries || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries, lastEvent]);

  const openStatusModal = (delivery, targetStatus) => {
    setNoteModal({
      open: true,
      delivery,
      targetStatus,
      notes: delivery.delivery_notes || "",
      lat: delivery.current_lat ?? "",
      lng: delivery.current_lng ?? "",
    });
  };

  const captureGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setNoteModal((prev) => ({
        ...prev,
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
      }));
    });
  };

  const submitStatusUpdate = async (e) => {
    e.preventDefault();
    const { delivery, targetStatus, notes, lat, lng } = noteModal;
    if (!delivery) return;
    setUpdatingId(delivery.id);
    try {
      const payload = { status: targetStatus, delivery_notes: notes };
      if (lat !== "" && lng !== "") {
        payload.current_lat = Number(lat);
        payload.current_lng = Number(lng);
      }
      await volunteerApi.updateDeliveryStatus(delivery.id, payload);
      pushToast({
        title: "Delivery Updated",
        message: `Delivery status changed to ${targetStatus.replace("_", " ")}.`,
      });
      setNoteModal({
        open: false,
        delivery: null,
        targetStatus: "",
        notes: "",
        lat: "",
        lng: "",
      });
      loadDeliveries();
    } catch (err) {
      pushToast({ title: "Update Failed", message: extractErrorMessage(err) });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <DashboardLayout title="My Deliveries">
      {loading ? (
        <LoadingSpinner />
      ) : deliveries.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          You have no delivery records yet.
        </div>
      ) : (
        <div className="space-y-4">
          {deliveries.map((d) => (
            <div
              key={d.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-slate-500">
                    {d.request_code}
                  </span>
                  <StatusBadge status={d.status} />
                </div>
                <h3 className="font-bold text-slate-900">{d.request_title}</h3>
                <p className="text-xs text-slate-600">
                  Drop-off: <strong>{d.dropoff_address}</strong>
                </p>
                {d.delivery_notes && (
                  <p className="text-xs text-slate-500">Notes: {d.delivery_notes}</p>
                )}
                <p className="text-[11px] text-slate-400">
                  Assigned: {formatDateTime(d.assigned_at)}
                  {d.picked_up_at ? ` · Picked Up: ${formatDateTime(d.picked_up_at)}` : ""}
                  {d.delivered_at ? ` · Delivered: ${formatDateTime(d.delivered_at)}` : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {d.status === "assigned" && (
                  <button
                    disabled={updatingId === d.id}
                    onClick={() => openStatusModal(d, "picked_up")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold"
                  >
                    <Package className="w-3.5 h-3.5" /> Mark Picked Up
                  </button>
                )}
                {d.status === "picked_up" && (
                  <button
                    disabled={updatingId === d.id}
                    onClick={() => openStatusModal(d, "in_transit")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                  >
                    <Truck className="w-3.5 h-3.5" /> Start Transit
                  </button>
                )}
                {(d.status === "picked_up" || d.status === "in_transit") && (
                  <button
                    disabled={updatingId === d.id}
                    onClick={() => openStatusModal(d, "delivered")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Delivered
                  </button>
                )}
                {["assigned", "picked_up", "in_transit"].includes(d.status) && (
                  <button
                    disabled={updatingId === d.id}
                    onClick={() => openStatusModal(d, "failed")}
                    className="px-3 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold"
                  >
                    Report Failed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={noteModal.open}
        onClose={() => setNoteModal((p) => ({ ...p, open: false }))}
        title={`Update Delivery — ${noteModal.targetStatus.replace("_", " ").toUpperCase()}`}
      >
        <form onSubmit={submitStatusUpdate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Delivery Notes / Handover Details
            </label>
            <textarea
              rows={3}
              value={noteModal.notes}
              onChange={(e) => setNoteModal((p) => ({ ...p, notes: e.target.value }))}
              placeholder="e.g., Picked up 15 water cans from Sion warehouse, en route via highway."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Current Coordinates (Optional)
              </span>
              <button
                type="button"
                onClick={captureGps}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700"
              >
                <Crosshair className="w-3.5 h-3.5" /> Attach GPS
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="any"
                placeholder="Latitude"
                value={noteModal.lat}
                onChange={(e) => setNoteModal((p) => ({ ...p, lat: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="number"
                step="any"
                placeholder="Longitude"
                value={noteModal.lng}
                onChange={(e) => setNoteModal((p) => ({ ...p, lng: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={updatingId !== null}
            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
          >
            {updatingId !== null ? "Updating..." : "Confirm Status Update"}
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
