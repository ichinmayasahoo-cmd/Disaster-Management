import { PRIORITY_COLORS } from "../../utils/constants";

export default function PriorityBadge({ tier, score }) {
  const normalized = (tier || "medium").toLowerCase();
  const cls = PRIORITY_COLORS[normalized] || PRIORITY_COLORS.medium;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}
    >
      <span className="capitalize">{normalized}</span>
      {score !== undefined && score !== null && (
        <span className="font-mono text-[11px] opacity-90">({Number(score).toFixed(0)})</span>
      )}
    </span>
  );
}
