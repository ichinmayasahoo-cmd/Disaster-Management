import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import DataTable from "../../components/common/DataTable";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { ngoApi } from "../../api/ngoApi";
import { RESOURCE_CATEGORIES } from "../../utils/constants";
import { useSocket } from "../../context/SocketContext";
import { extractErrorMessage, formatDateTime } from "../../utils/formatters";

export default function DonationsPage() {
  const { pushToast } = useSocket();
  const [donations, setDonations] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    inventory_id: "",
    title: "",
    category: "water",
    quantity_donated: 100,
    unit: "cans",
    expiry_date: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  const loadDonations = useCallback(async () => {
    try {
      const [donRes, invRes] = await Promise.all([
        ngoApi.getDonations(),
        ngoApi.getInventory(),
      ]);
      setDonations(donRes.donations || []);
      setInventoryItems(invRes.inventory || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDonations();
  }, [loadDonations]);

  const handleInventorySelect = (invId) => {
    if (!invId) {
      setForm((p) => ({ ...p, inventory_id: "" }));
      return;
    }
    const item = inventoryItems.find((i) => String(i.id) === String(invId));
    if (item) {
      setForm((p) => ({
        ...p,
        inventory_id: String(item.id),
        title: `Restock: ${item.item_name}`,
        category: item.category,
        unit: item.unit,
        expiry_date: item.expiry_date || "",
      }));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await ngoApi.createDonation({
        ...form,
        inventory_id: form.inventory_id ? Number(form.inventory_id) : null,
        expiry_date: form.expiry_date || null,
        quantity_donated: Number(form.quantity_donated),
      });
      pushToast({
        title: "Donation Logged",
        message: "Donation recorded and added to available inventory.",
      });
      setModalOpen(false);
      setForm({
        inventory_id: "",
        title: "",
        category: "water",
        quantity_donated: 100,
        unit: "cans",
        expiry_date: "",
        notes: "",
      });
      loadDonations();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "title",
      header: "Donation Batch",
      render: (d) => (
        <div>
          <p className="font-semibold text-slate-900">{d.title}</p>
          {d.notes && <p className="text-xs text-slate-500">{d.notes}</p>}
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
      header: "Logged At",
      render: (d) => <span className="text-xs text-slate-500">{formatDateTime(d.created_at)}</span>,
    },
  ];

  return (
    <DashboardLayout title="Donations & Supply Pledges">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600">
            New donations automatically stock your active relief inventory.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Log Relief Donation
          </button>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <DataTable
            columns={columns}
            data={donations}
            emptyMessage="No donations logged yet."
          />
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log New Relief Donation"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {inventoryItems.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Stock Destination (Optional Restock)
              </label>
              <select
                value={form.inventory_id}
                onChange={(e) => handleInventorySelect(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">Create New Inventory Item</option>
                {inventoryItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    Restock: {item.item_name} ({item.quantity_available} {item.unit})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Donation Title / Resource Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Community Drive Bottled Water"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Category
              </label>
              <select
                value={form.category}
                disabled={Boolean(form.inventory_id)}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white disabled:bg-slate-100"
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
                Quantity *
              </label>
              <input
                type="number"
                min={1}
                required
                value={form.quantity_donated}
                onChange={(e) => setForm({ ...form, quantity_donated: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Unit
              </label>
              <input
                type="text"
                required
                disabled={Boolean(form.inventory_id)}
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Expiry Date
              </label>
              <input
                type="date"
                value={form.expiry_date}
                onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm"
          >
            {saving ? "Logging..." : "Submit Donation"}
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
