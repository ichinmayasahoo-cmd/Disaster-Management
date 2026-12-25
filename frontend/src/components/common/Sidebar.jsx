import { NavLink } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Box,
  ClipboardList,
  Compass,
  HeartHandshake,
  LayoutDashboard,
  Map,
  PlusCircle,
  ShieldAlert,
  Truck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const NAV_BY_ROLE = {
  citizen: [
    { to: "/citizen", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/citizen/new-request", label: "New Request", icon: PlusCircle },
    { to: "/citizen/requests", label: "My Requests", icon: ClipboardList },
    { to: "/map", label: "Disaster Heatmap", icon: Map },
    { to: "/profile", label: "My Profile", icon: UserCircle },
  ],
  volunteer: [
    { to: "/volunteer", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/volunteer/nearby", label: "Nearby Requests", icon: Compass },
    { to: "/volunteer/deliveries", label: "My Deliveries", icon: Truck },
    { to: "/map", label: "Disaster Heatmap", icon: Map },
    { to: "/profile", label: "My Profile", icon: UserCircle },
  ],
  ngo: [
    { to: "/ngo", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/ngo/inventory", label: "Inventory", icon: Box },
    { to: "/ngo/donations", label: "Donations", icon: HeartHandshake },
    { to: "/ngo/distributions", label: "Matches & Dispatch", icon: Truck },
    { to: "/map", label: "Disaster Heatmap", icon: Map },
    { to: "/profile", label: "Organization Profile", icon: UserCircle },
  ],
  admin: [
    { to: "/admin", label: "Command Center", icon: LayoutDashboard, end: true },
    { to: "/admin/requests", label: "Request Triage", icon: ClipboardList },
    { to: "/admin/zones", label: "Disaster Zones", icon: ShieldAlert },
    { to: "/admin/users", label: "Users & NGOs", icon: Users },
    { to: "/admin/analytics", label: "Analytics & Reports", icon: BarChart3 },
    { to: "/map", label: "Disaster Heatmap", icon: Map },
    { to: "/profile", label: "Admin Profile", icon: UserCircle },
  ],
};

export default function Sidebar({ mobileOpen, onClose }) {
  const { user } = useAuth();
  const items = NAV_BY_ROLE[user?.role] || [];

  const navContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200 w-64">
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-sky-600 text-white">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-bold text-white text-base tracking-tight">
              DisasterConnect
            </span>
            <p className="text-[10px] uppercase tracking-widest text-sky-400 font-semibold">
              {user?.role} Portal
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="lg:hidden p-1 text-slate-400 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? "bg-sky-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800 text-xs text-slate-400">
        <p className="font-semibold text-slate-200 truncate">{user?.full_name}</p>
        <p className="truncate mt-0.5">{user?.email}</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0">{navContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={onClose} />
          <div className="relative z-10">{navContent}</div>
        </div>
      )}
    </>
  );
}
