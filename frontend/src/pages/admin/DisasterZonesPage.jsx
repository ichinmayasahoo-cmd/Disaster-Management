import { useCallback, useEffect, useState } from "react";
import { Edit2, Plus, Trash2 } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import PriorityBadge from "../../components/common/PriorityBadge";
import Modal from "../../components/common/Modal";
import LocationPicker from "../../components/maps/LocationPicker";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { zonesApi } from "../../api/zonesApi";
import { DISASTER_TYPES, URGENCY_LEVELS } from "../../utils/constants";
import { useSocket } from "../../context/SocketContext";
import { extractErrorMessage } from "../../utils/formatters";

const EMPTY_ZONE_FORM = {
  name: "",
  disaster_type: "flood",
  severity: "high",
  status: "active",
  center_lat: 19.076,
  center_lng: 72.8777,
  radius_km: 5,
  description: "",
};

export default function DisasterZonesPage() {
  const { pushToast } = useSocket();
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [form, setForm] = useState(EMPTY_ZONE_FORM);
  const [saving, setSaving] = useState(false);

  const loadZones = useCallback(async () => {
    try {
      const data = await zonesApi.listZones();
      setZones(data.zones || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  const openCreateModal = () => {
    setEditingZone(null);
    setForm(EMPTY_ZONE_FORM);
    setModalOpen(true);
  };

  const openEditModal = (z) => {
    setEditingZone(z);
    setForm({
      name: z.name,
      disaster_type: z.disaster_type,
      severity: z.severity,
      status: z.status,
      center_lat: z.center_lat,
      center_lng: z.center_lng,
      radius_km: z.radius_km,
      description: z.description || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, radius_km: Number(form.radius_km) };
      if (editingZone) {
        await zonesApi.updateZone(editingZone.id, payload);
        pushToast({
          title: "Zone Updated",
          message: "Zone updated and affected request priorities recalculated.",
        });
      } else {
        await zonesApi.createZone(payload);
        pushToast({
          title: "Disaster Zone Declared",
          message: "Active requests inside this radius have been automatically reprioritized.",
        });
      }
      setModalOpen(false);
      setEditingZone(null);
      loadZones();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await zonesApi.updateZone(id, { status });
      pushToast({ title: "Zone Updated", message: `Zone marked as ${status}.` });
      loadZones();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const handleDelete = async (id) => {
    try {
      await zonesApi.deleteZone(id);
      pushToast({ title: "Deleted", message: "Disaster zone removed." });
      loadZones();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const columns = [
    {
      key: "name",
      header: "Zone Name",
      render: (z) => (
        <div>
          <p className="font-semibold text-slate-900">{z.name}</p>
          <p className="text-xs text-slate-500 capitalize">
            {z.disaster_type} · Radius {z.radius_km} km
          </p>
        </div>
      ),
    },
    {
      key: "severity",
      header: "Severity",
      render: (z) => <PriorityBadge tier={z.severity} />,
    },
    {
      key: "status",
      header: "Status",
      render: (z) => <StatusBadge status={z.status} />,
    },
    {
      key: "actions",
      header: "Manage",
      render: (z) => (
        <div className="flex items-center gap-2">
          <select
            value={z.status}
            onChange={(e) => handleStatusChange(z.id, e.target.value)}
            className="px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="active">Active</option>
            <option value="contained">Contained</option>
            <option value="closed">Closed</option>
          </select>
          <button
            onClick={() => openEditModal(z)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Edit zone"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleDelete(z.id)}
            className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
            aria-label="Delete zone"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout title="Disaster Zone Management">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600">
            Active zones appear on the live map and boost AI priority for affected citizens.
          </p>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Declare Disaster Zone
          </button>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <DataTable columns={columns} data={zones} emptyMessage="No disaster zones declared." />
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingZone(null);
        }}
        title={editingZone ? `Edit Disaster Zone — ${editingZone.name}` : "Declare New Disaster Zone"}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Zone Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Coastal Cyclone Sector B"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className={`grid ${editingZone ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"} gap-3`}>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
              <select
                value={form.disaster_type}
                onChange={(e) => setForm({ ...form, disaster_type: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {DISASTER_TYPES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Severity
              </label>
              <select
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {URGENCY_LEVELS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Radius (km)
              </label>
              <input
                type="number"
                step="0.5"
                min={0.5}
                max={500}
                value={form.radius_km}
                onChange={(e) => setForm({ ...form, radius_km: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            {editingZone && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="active">Active</option>
                  <option value="contained">Contained</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <LocationPicker
            lat={form.center_lat}
            lng={form.center_lng}
            onChange={(lat, lng) =>
              setForm((p) => ({ ...p, center_lat: lat, center_lng: lng }))
            }
            heightClass="h-48"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-semibold text-sm"
          >
            {saving
              ? "Saving..."
              : editingZone
              ? "Save Zone Changes & Recalculate"
              : "Create Zone & Alert Volunteers"}
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
