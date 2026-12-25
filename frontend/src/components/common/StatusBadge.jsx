import { STATUS_COLORS } from "../../utils/constants";
import { formatStatusLabel } from "../../utils/formatters";

export default function StatusBadge({ status }) {
  const key = (status || "pending").toLowerCase();
  const cls = STATUS_COLORS[key] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}
    >
      {formatStatusLabel(key)}
    </span>
  );
}
