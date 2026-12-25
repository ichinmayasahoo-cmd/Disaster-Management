import { useCallback, useEffect, useState } from "react";
import { Edit2, Plus, Trash2 } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { ngoApi } from "../../api/ngoApi";
import { RESOURCE_CATEGORIES } from "../../utils/constants";
import { useSocket } from "../../context/SocketContext";
import { extractErrorMessage, formatDate } from "../../utils/formatters";

const EMPTY_FORM = {
  category: "food",
  item_name: "",
  description: "",
  quantity_available: 50,
  unit: "packs",
  expiry_date: "",
};

export default function InventoryPage() {
  const { pushToast } = useSocket();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadInventory = useCallback(async () => {
    try {
      const data = await ngoApi.getInventory();
      setItems(data.inventory || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      category: item.category,
      item_name: item.item_name,
      description: item.description || "",
      quantity_available: item.quantity_available,
      unit: item.unit,
      expiry_date: item.expiry_date || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        quantity_available: Number(form.quantity_available),
        expiry_date: form.expiry_date || null,
      };
      if (editing) {
        await ngoApi.updateInventory(editing.id, payload);
        pushToast({ title: "Updated", message: "Inventory item updated." });
      } else {
        await ngoApi.addInventory(payload);
        pushToast({ title: "Added", message: "Inventory item added." });
      }
      setModalOpen(false);
      loadInventory();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await ngoApi.deleteInventory(id);
      pushToast({ title: "Removed", message: "Inventory item deleted." });
      loadInventory();
    } catch (err) {
      pushToast({ title: "Cannot Delete", message: extractErrorMessage(err) });
    }
  };

  const columns = [
    {
      key: "item_name",
      header: "Item",
      render: (i) => (
        <div>
          <p className="font-semibold text-slate-900">{i.item_name}</p>
          <p className="text-xs text-slate-500 capitalize">{i.category}</p>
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
    {
      key: "actions",
      header: "Actions",
      render: (i) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => openEdit(i)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Edit inventory"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleDelete(i.id)}
            className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
            aria-label="Delete inventory"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout title="NGO Inventory Management">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600">
            Maintain accurate stock counts for AI Smart Resource Matching.
          </p>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Inventory Item
          </button>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <DataTable
            columns={columns}
            data={items}
            emptyMessage="No inventory items yet. Add stock or log a donation."
          />
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Update Inventory Item" : "Add Inventory Item"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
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
                Unit
              </label>
              <input
                type="text"
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Item Name *
            </label>
            <input
              type="text"
              required
              value={form.item_name}
              onChange={(e) => setForm({ ...form, item_name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Available Quantity *
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.quantity_available}
                onChange={(e) => setForm({ ...form, quantity_available: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Expiry Date (optional)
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
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm"
          >
            {saving ? "Saving..." : editing ? "Save Changes" : "Add Item"}
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
