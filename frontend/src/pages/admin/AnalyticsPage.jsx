import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  CategoryBarChart,
  DailyTrendChart,
  NgoContributionChart,
  PriorityPieChart,
} from "../../components/charts/AnalyticsCharts";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { adminApi } from "../../api/adminApi";
import { formatDate, formatDateTime } from "../../utils/formatters";

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [donations, setDonations] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [activeTab, setActiveTab] = useState("deliveries");
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [anaRes, delRes, donRes] = await Promise.all([
        adminApi.getAnalytics(),
        adminApi.getDeliveries(),
        adminApi.getDonations(),
      ]);
      setAnalytics(anaRes);
      setDeliveries(delRes.deliveries || []);
      setDonations(donRes.donations || []);
      setInventory(donRes.inventory || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportCsv = async () => {
    const blob = await adminApi.exportCsv();
    const url = window.URL.createObjectURL(new Blob([blob]));
    const a = document.createElement("a");
    a.href = url;
    a.download = "disasterconnect_report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const deliveryColumns = [
    {
      key: "request_code",
      header: "Request",
      render: (d) => (
        <div>
          <span className="font-mono text-xs text-slate-500">{d.request_code}</span>
          <p className="font-semibold text-slate-900">{d.request_title}</p>
        </div>
      ),
    },
    {
      key: "volunteer_name",
      header: "Volunteer",
      render: (d) => <span className="text-xs font-medium">{d.volunteer_name}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: "assigned_at",
      header: "Assigned",
      render: (d) => <span className="text-xs text-slate-500">{formatDateTime(d.assigned_at)}</span>,
    },
  ];

  const donationColumns = [
    {
      key: "title",
      header: "Donation Batch",
      render: (d) => (
        <div>
          <p className="font-semibold text-slate-900">{d.title}</p>
          <p className="text-xs text-slate-500">{d.ngo_name}</p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (d) => <span className="capitalize text-xs font-semibold">{d.category}</span>,
    },
    {
      key: "quantity_donated",
      header: "Quantity",
      render: (d) => (
        <span className="font-mono text-xs font-bold">
          {d.quantity_donated} {d.unit}
        </span>
      ),
    },
    {
      key: "created_at",
      header: "Logged",
      render: (d) => <span className="text-xs text-slate-500">{formatDateTime(d.created_at)}</span>,
    },
  ];

  const inventoryColumns = [
    {
      key: "item_name",
      header: "Resource Item",
      render: (i) => (
        <div>
          <p className="font-semibold text-slate-900">{i.item_name}</p>
          <p className="text-xs text-slate-500">
            {i.ngo_name} · <span className="capitalize">{i.category}</span>
          </p>
        </div>
      ),
    },
    {
      key: "quantity_available",
      header: "Available",
      render: (i) => (
        <span className="font-mono text-xs font-bold">
          {i.quantity_available} {i.unit}
        </span>
      ),
    },
    {
      key: "quantity_reserved",
      header: "Reserved",
      render: (i) => (
        <span className="font-mono text-xs text-slate-600">
          {i.quantity_reserved} {i.unit}
        </span>
      ),
    },
    {
      key: "expiry_date",
      header: "Expiry",
      render: (i) => <span className="text-xs text-slate-500">{formatDate(i.expiry_date)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (i) => <StatusBadge status={i.status} />,
    },
  ];

  return (
    <DashboardLayout title="Analytics & Operational Reports">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-sm text-slate-600">
              Total Requests: <strong>{analytics?.kpis?.total_requests}</strong> · Delivered:{" "}
              <strong>{analytics?.kpis?.delivered_requests}</strong> · Donations:{" "}
              <strong>{analytics?.kpis?.total_donations}</strong> · Total Stock:{" "}
              <strong>{analytics?.kpis?.total_stock_units}</strong> units
            </div>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              <Download className="w-4 h-4" /> Export CSV Report
            </button>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <CategoryBarChart data={analytics?.charts?.requests_by_category || []} />
            <PriorityPieChart data={analytics?.charts?.requests_by_priority || []} />
            <DailyTrendChart data={analytics?.charts?.daily_trend || []} />
            <NgoContributionChart data={analytics?.charts?.ngo_contributions || []} />
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {[
                  { id: "deliveries", label: `Deliveries (${deliveries.length})` },
                  { id: "donations", label: `Donations (${donations.length})` },
                  { id: "inventory", label: `Global Inventory (${inventory.length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      activeTab === tab.id
                        ? "bg-sky-600 text-white border-sky-600"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === "deliveries" && (
              <DataTable
                columns={deliveryColumns}
                data={deliveries.slice(0, 20)}
                emptyMessage="No deliveries recorded yet."
              />
            )}
            {activeTab === "donations" && (
              <DataTable
                columns={donationColumns}
                data={donations}
                emptyMessage="No NGO donations logged yet."
              />
            )}
            {activeTab === "inventory" && (
              <DataTable
                columns={inventoryColumns}
                data={inventory}
                emptyMessage="No NGO inventory stocked yet."
              />
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
