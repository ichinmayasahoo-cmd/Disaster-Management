export const RESOURCE_CATEGORIES = [
  { value: "food", label: "Food & Rations" },
  { value: "water", label: "Clean Drinking Water" },
  { value: "medicine", label: "Medicines & First Aid" },
  { value: "clothes", label: "Clothes & Blankets" },
  { value: "shelter", label: "Shelter & Tents" },
];

export const URGENCY_LEVELS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

export const DISASTER_TYPES = [
  { value: "flood", label: "Flood" },
  { value: "cyclone", label: "Cyclone" },
  { value: "earthquake", label: "Earthquake" },
  { value: "fire", label: "Fire" },
  { value: "landslide", label: "Landslide" },
  { value: "other", label: "Other Emergency" },
];

export const PRIORITY_COLORS = {
  critical: "bg-red-50 text-red-700 border-red-200 ring-red-600/20",
  high: "bg-amber-50 text-amber-700 border-amber-200 ring-amber-600/20",
  medium: "bg-sky-50 text-sky-700 border-sky-200 ring-sky-600/20",
  low: "bg-slate-100 text-slate-700 border-slate-200 ring-slate-500/20",
};

export const STATUS_COLORS = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  verified: "bg-sky-50 text-sky-700 border-sky-200",
  matched: "bg-indigo-50 text-indigo-700 border-indigo-200",
  assigned: "bg-purple-50 text-purple-700 border-purple-200",
  picked_up: "bg-cyan-50 text-cyan-700 border-cyan-200",
  in_transit: "bg-blue-50 text-blue-700 border-blue-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  fulfilled: "bg-emerald-50 text-emerald-700 border-emerald-200",
  confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  proposed: "bg-amber-50 text-amber-700 border-amber-200",
  available: "bg-emerald-50 text-emerald-700 border-emerald-200",
  low_stock: "bg-amber-50 text-amber-700 border-amber-200",
  depleted: "bg-red-50 text-red-700 border-red-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  failed: "bg-red-50 text-red-700 border-red-200",
  active: "bg-red-50 text-red-700 border-red-200",
  contained: "bg-amber-50 text-amber-700 border-amber-200",
  closed: "bg-slate-100 text-slate-600 border-slate-200",
};

export const DEFAULT_MAP_CENTER = [19.076, 72.8777];
