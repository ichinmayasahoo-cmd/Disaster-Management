import { useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import LocationPicker from "../../components/maps/LocationPicker";
import StatusBadge from "../../components/common/StatusBadge";
import { authApi } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "../../utils/formatters";

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    address: user?.address || "",
    latitude: user?.latitude ?? 19.076,
    longitude: user?.longitude ?? 72.8777,
    vehicle_type: user?.volunteer_profile?.vehicle_type || "",
    max_capacity_kg: user?.volunteer_profile?.max_capacity_kg || 25,
    service_radius_km: user?.volunteer_profile?.service_radius_km || 20,
    warehouse_address: user?.ngo_profile?.warehouse_address || "",
    warehouse_lat: user?.ngo_profile?.warehouse_lat ?? user?.latitude ?? 19.076,
    warehouse_lng: user?.ngo_profile?.warehouse_lng ?? user?.longitude ?? 72.8777,
    description: user?.ngo_profile?.description || "",
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const payload =
        user?.role === "ngo"
          ? {
              ...form,
              latitude: form.warehouse_lat,
              longitude: form.warehouse_lng,
            }
          : form;
      await authApi.updateProfile(payload);
      await refreshProfile();
      setFeedback({ type: "success", text: "Profile updated successfully." });
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="My Profile">
      <div className="max-w-3xl bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{user?.full_name}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold capitalize">
              {user?.role}
            </span>
            {user?.ngo_profile && (
              <StatusBadge status={user.ngo_profile.verification_status} />
            )}
          </div>
        </div>

        {feedback.text && (
          <div
            className={`p-3 rounded-xl text-sm border ${
              feedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Phone
              </label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {user?.role === "volunteer" && (
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Vehicle Type
                </label>
                <input
                  type="text"
                  value={form.vehicle_type}
                  onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Max Capacity (kg)
                </label>
                <input
                  type="number"
                  value={form.max_capacity_kg}
                  onChange={(e) => setForm({ ...form, max_capacity_kg: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Service Radius (km)
                </label>
                <input
                  type="number"
                  value={form.service_radius_km}
                  onChange={(e) => setForm({ ...form, service_radius_km: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {user?.role === "ngo" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Warehouse Address
                </label>
                <input
                  type="text"
                  value={form.warehouse_address}
                  onChange={(e) => setForm({ ...form, warehouse_address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Organization Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-600">
              {user?.role === "ngo" ? "Warehouse Coordinates" : "Location Coordinates"}{" "}
              <span className="font-mono text-slate-500">
                ({user?.role === "ngo" ? form.warehouse_lat : form.latitude},{" "}
                {user?.role === "ngo" ? form.warehouse_lng : form.longitude})
              </span>
            </p>
            <LocationPicker
              lat={user?.role === "ngo" ? form.warehouse_lat : form.latitude}
              lng={user?.role === "ngo" ? form.warehouse_lng : form.longitude}
              onChange={(lat, lng) =>
                setForm((prev) =>
                  user?.role === "ngo"
                    ? { ...prev, warehouse_lat: lat, warehouse_lng: lng }
                    : { ...prev, latitude: lat, longitude: lng }
                )
              }
              heightClass="h-56"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
