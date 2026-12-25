import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Building2,
  MapPin,
  Radio,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { zonesApi } from "../../api/zonesApi";
import { useAuth } from "../../context/AuthContext";
import { ROLE_HOME } from "../../components/common/ProtectedRoute";

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    zonesApi
      .getPublicStats()
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-600 text-white shadow-sm">
              <Activity className="w-5 h-5" />
            </div>
            <span className="font-display font-extrabold text-xl tracking-tight text-slate-900">
              DisasterConnect
            </span>
          </Link>

          <nav className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <Link
                to={ROLE_HOME[user.role] || "/"}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                Open Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  Get Started <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(2,132,199,0.28),_transparent_55%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 relative">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/15 border border-red-400/30 text-red-300 text-xs font-semibold mb-6">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              AI-Powered Emergency Relief Coordination
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold tracking-tight leading-tight">
              Rapid Disaster Relief,{" "}
              <span className="text-sky-400">Intelligently Prioritized.</span>
            </h1>
            <p className="mt-6 text-lg text-slate-300 leading-relaxed max-w-2xl">
              DisasterConnect unifies affected citizens, NGOs, field volunteers, and
              command administrators in real time—combining explainable AI priority
              scoring, smart resource matching, and interactive disaster heatmaps.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold shadow-lg shadow-sky-900/40 transition-colors"
              >
                Request or Volunteer Now <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold transition-colors"
              >
                Command Portal Login
              </Link>
            </div>
          </div>

          {/* Live System Counters */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Active Disaster Zones",
                value: stats ? stats.active_zones : "—",
                icon: MapPin,
              },
              {
                label: "Relief Requests Delivered",
                value: stats ? stats.requests_resolved : "—",
                icon: ShieldCheck,
              },
              {
                label: "Active Field Volunteers",
                value: stats ? stats.active_volunteers : "—",
                icon: Truck,
              },
              {
                label: "Verified Partner NGOs",
                value: stats ? stats.verified_ngos : "—",
                icon: Building2,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-slate-800/70 backdrop-blur border border-slate-700/80 rounded-2xl p-5"
              >
                <div className="flex items-center justify-between text-sky-400 mb-2">
                  <item.icon className="w-5 h-5" />
                </div>
                <p className="text-3xl font-display font-bold text-white">
                  {item.value}
                </p>
                <p className="text-xs text-slate-400 mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core AI & Geospatial Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl font-display font-bold text-slate-900">
            Engineered for High-Stakes Emergency Response
          </h2>
          <p className="mt-3 text-slate-600">
            Every request, inventory batch, and dispatch update flows through a
            transparent, real-time decision pipeline.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="p-3 rounded-xl bg-red-50 text-red-600 w-fit mb-4">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              AI Priority Scoring
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Automatically ranks emergency requests from 0–100 using medical urgency,
              children and elderly vulnerability, affected headcount, and active
              disaster zone severity.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 w-fit mb-4">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              Smart Resource Matching
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Pairs verified citizen needs with nearby approved NGO warehouses using
              Haversine distance, stock coverage, and expiry-aware prioritization.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="p-3 rounded-xl bg-sky-50 text-sky-600 w-fit mb-4">
              <MapPin className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              Live Heatmap & Tracking
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Interactive Leaflet + OpenStreetMap disaster zones and density heatmaps
              paired with WebSocket alerts from pickup to doorstep delivery.
            </p>
          </div>
        </div>
      </section>

      {/* Four Roles */}
      <section className="bg-white border-t border-slate-200 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-display font-bold text-slate-900 text-center mb-12">
            Four Connected Portals, One Mission
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                role: "Citizens",
                icon: Users,
                desc: "Submit geolocated requests for food, water, medicine, clothes, or shelter and track relief live.",
              },
              {
                role: "Volunteers",
                icon: Truck,
                desc: "Discover nearby prioritized requests, accept delivery assignments, and update dispatch milestones.",
              },
              {
                role: "NGOs",
                icon: Building2,
                desc: "Manage relief warehouse inventory, record donations, and confirm AI-matched supply allocations.",
              },
              {
                role: "Administrators",
                icon: ShieldCheck,
                desc: "Verify requests, declare disaster zones, approve NGOs, and monitor analytics & reports.",
              },
            ].map((card) => (
              <div
                key={card.role}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-6"
              >
                <card.icon className="w-6 h-6 text-sky-600 mb-3" />
                <h3 className="font-bold text-slate-900">{card.role}</h3>
                <p className="mt-2 text-sm text-slate-600">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-slate-900 text-slate-400 py-8 text-center text-xs">
        DisasterConnect — AI-Powered Disaster Resource Sharing & Emergency Response Management System
      </footer>
    </div>
  );
}
