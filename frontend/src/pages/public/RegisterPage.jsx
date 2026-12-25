import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, AlertCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { ROLE_HOME } from "../../components/common/ProtectedRoute";
import LocationPicker from "../../components/maps/LocationPicker";
import { extractErrorMessage } from "../../utils/formatters";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState("citizen");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
    latitude: 19.076,
    longitude: 72.8777,
    // Volunteer
    vehicle_type: "Two-Wheeler",
    max_capacity_kg: 30,
    service_radius_km: 25,
    // NGO
    organization_name: "",
    registration_number: "",
    description: "",
    warehouse_address: "",
    warehouse_lat: 19.076,
    warehouse_lng: 72.8777,
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        role,
        ...(role === "citizen" ? { latitude: null, longitude: null } : {}),
      };
      const user = await register(payload);
      navigate(ROLE_HOME[user.role] || "/", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <Link to="/" className="flex items-center justify-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-600 text-white">
            <Activity className="w-6 h-6" />
          </div>
          <span className="font-display font-extrabold text-2xl text-slate-900">
            DisasterConnect
          </span>
        </Link>

        <div className="mt-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <h2 className="text-2xl font-display font-bold text-slate-900">
            Create an Account
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Select your role to join the emergency response network.
          </p>

          {/* Role Selector */}
          <div className="grid grid-cols-3 gap-3 mt-5">
            {[
              { id: "citizen", label: "Citizen", hint: "Request emergency aid" },
              { id: "volunteer", label: "Volunteer", hint: "Deliver relief supplies" },
              { id: "ngo", label: "NGO Partner", hint: "Donate & manage stock" },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRole(r.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  role === r.id
                    ? "border-sky-600 bg-sky-50 ring-2 ring-sky-600/20"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <p className="text-sm font-bold text-slate-900">{r.label}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{r.hint}</p>
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => updateField("full_name", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Password (min 6 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Address / Locality
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            {role === "volunteer" && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Volunteer Operational Details
                </p>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Vehicle Type
                    </label>
                    <input
                      type="text"
                      value={form.vehicle_type}
                      onChange={(e) => updateField("vehicle_type", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Capacity (kg)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={form.max_capacity_kg}
                      onChange={(e) => updateField("max_capacity_kg", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Service Radius (km)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={form.service_radius_km}
                      onChange={(e) => updateField("service_radius_km", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <LocationPicker
                  lat={form.latitude}
                  lng={form.longitude}
                  onChange={(lat, lng) => {
                    updateField("latitude", lat);
                    updateField("longitude", lng);
                  }}
                  heightClass="h-48"
                />
              </div>
            )}

            {role === "ngo" && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  NGO Organization & Warehouse Details
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Organization Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.organization_name}
                      onChange={(e) => updateField("organization_name", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Registration Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.registration_number}
                      onChange={(e) => updateField("registration_number", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Warehouse Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.warehouse_address}
                    onChange={(e) => updateField("warehouse_address", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Mission / Focus Areas
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <LocationPicker
                  lat={form.warehouse_lat}
                  lng={form.warehouse_lng}
                  onChange={(lat, lng) => {
                    updateField("warehouse_lat", lat);
                    updateField("warehouse_lng", lng);
                  }}
                  heightClass="h-48"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors"
            >
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-sky-600 hover:text-sky-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
