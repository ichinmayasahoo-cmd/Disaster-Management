import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, BrainCircuit, CheckCircle2 } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import LocationPicker from "../../components/maps/LocationPicker";
import PriorityBadge from "../../components/common/PriorityBadge";
import { requestsApi } from "../../api/requestsApi";
import { RESOURCE_CATEGORIES, URGENCY_LEVELS } from "../../utils/constants";
import { extractErrorMessage } from "../../utils/formatters";
import { useAuth } from "../../context/AuthContext";

export default function NewRequestPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "water",
    item_details: "",
    quantity_requested: 10,
    unit: "units",
    people_affected: 5,
    children_count: 0,
    elderly_count: 0,
    has_medical_emergency: false,
    reported_urgency: "high",
    address: user?.address || "",
    latitude: user?.latitude ?? 19.076,
    longitude: user?.longitude ?? 72.8777,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdReq, setCreatedReq] = useState(null);

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await requestsApi.create({
        ...form,
        quantity_requested: Number(form.quantity_requested),
        people_affected: Number(form.people_affected),
        children_count: Number(form.children_count),
        elderly_count: Number(form.elderly_count),
      });
      setCreatedReq(data.request);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to submit emergency request."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="New Emergency Request">
      {createdReq ? (
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-3 text-emerald-600">
            <CheckCircle2 className="w-8 h-8" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Request Submitted ({createdReq.request_code})
              </h2>
              <p className="text-sm text-slate-500">
                Administrators have been alerted in real time.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <BrainCircuit className="w-4 h-4 text-sky-600" /> AI Priority Assessment
              </span>
              <PriorityBadge
                tier={createdReq.priority_tier}
                score={createdReq.ai_priority_score}
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <p className="text-slate-500">Medical Factor</p>
                <p className="font-bold text-slate-900">
                  {createdReq.ai_score_breakdown?.medical_emergency_pts ?? 0} pts
                </p>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <p className="text-slate-500">Vulnerability</p>
                <p className="font-bold text-slate-900">
                  {createdReq.ai_score_breakdown?.vulnerability_pts ?? 0} pts
                </p>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <p className="text-slate-500">Zone Multiplier</p>
                <p className="font-bold text-slate-900">
                  {createdReq.ai_score_breakdown?.disaster_zone_pts ?? 0} pts
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigate("/citizen/requests")}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm"
            >
              Track My Requests
            </button>
            <button
              onClick={() => setCreatedReq(null)}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50"
            >
              Submit Another
            </button>
          </div>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <h2 className="text-xl font-display font-bold text-slate-900">
            Request Emergency Resources
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Provide accurate headcount and location so volunteers and NGOs can reach you quickly.
          </p>

          {error && (
            <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Emergency Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Clean water & baby formula for flooded apartment block"
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Resource Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => update("category", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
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
                  Reported Urgency *
                </label>
                <select
                  value={form.reported_urgency}
                  onChange={(e) => update("reported_urgency", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {URGENCY_LEVELS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Specific Item Details *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., 20L Water Cans"
                  value={form.item_details}
                  onChange={(e) => update("item_details", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Quantity Needed *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.quantity_requested}
                  onChange={(e) => update("quantity_requested", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Unit *
                </label>
                <input
                  type="text"
                  required
                  placeholder="cans / packs / kits"
                  value={form.unit}
                  onChange={(e) => update("unit", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Total People Affected *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.people_affected}
                  onChange={(e) => update("people_affected", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Children (Age ≤ 12)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.children_count}
                  onChange={(e) => update("children_count", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Elderly (Age ≥ 60)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.elderly_count}
                  onChange={(e) => update("elderly_count", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 p-4 rounded-xl border border-red-200 bg-red-50/60 cursor-pointer">
              <input
                type="checkbox"
                checked={form.has_medical_emergency}
                onChange={(e) => update("has_medical_emergency", e.target.checked)}
                className="rounded border-red-300 text-red-600 focus:ring-red-500 h-4 w-4"
              />
              <div>
                <p className="text-sm font-bold text-red-900">
                  Contains Critical Medical Emergency
                </p>
                <p className="text-xs text-red-700">
                  Check if anyone requires urgent medical aid, insulin, oxygen, or trauma care.
                </p>
              </div>
            </label>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Situation Description
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Access road conditions, floor/landmark details..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Delivery Address / Landmark *
              </label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => update("address", e.target.value)}
                placeholder="Building, street, shelter camp name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <LocationPicker
              lat={form.latitude}
              lng={form.longitude}
              onChange={(lat, lng) => {
                update("latitude", lat);
                update("longitude", lng);
              }}
            />

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-semibold text-sm shadow-sm"
            >
              {submitting ? "Calculating AI Priority & Submitting..." : "Submit Emergency Request"}
            </button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
