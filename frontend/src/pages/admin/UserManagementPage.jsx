import { useCallback, useEffect, useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { adminApi } from "../../api/adminApi";
import { useSocket } from "../../context/SocketContext";
import { extractErrorMessage } from "../../utils/formatters";

export default function UserManagementPage() {
  const { pushToast } = useSocket();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    try {
      const data = await adminApi.listUsers(roleFilter ? { role: roleFilter } : {});
      setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggleActive = async (user) => {
    try {
      await adminApi.toggleUserStatus(user.id, !user.is_active);
      pushToast({
        title: "Account Updated",
        message: `${user.full_name} is now ${!user.is_active ? "active" : "suspended"}.`,
      });
      loadUsers();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const handleVerifyNgo = async (ngoId, verification_status) => {
    try {
      await adminApi.verifyNgo(ngoId, verification_status);
      pushToast({ title: "NGO Updated", message: `NGO marked as ${verification_status}.` });
      loadUsers();
    } catch (err) {
      pushToast({ title: "Error", message: extractErrorMessage(err) });
    }
  };

  const columns = [
    {
      key: "full_name",
      header: "User",
      render: (u) => (
        <div>
          <p className="font-semibold text-slate-900">{u.full_name}</p>
          <p className="text-xs text-slate-500">
            {u.email} · {u.phone}
          </p>
          {u.ngo_profile && (
            <p className="text-xs text-sky-700 font-medium mt-0.5">
              NGO: {u.ngo_profile.organization_name} ({u.ngo_profile.registration_number})
            </p>
          )}
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (u) => <span className="capitalize text-xs font-semibold">{u.role}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (u) => (
        <div className="flex flex-col gap-1 items-start">
          <StatusBadge status={u.is_active ? "approved" : "rejected"} />
          {u.ngo_profile && <StatusBadge status={u.ngo_profile.verification_status} />}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (u) => (
        <div className="flex flex-wrap gap-1.5">
          {u.role !== "admin" && (
            <button
              onClick={() => handleToggleActive(u)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                u.is_active
                  ? "border-red-200 text-red-700 hover:bg-red-50"
                  : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              }`}
            >
              {u.is_active ? "Suspend" : "Activate"}
            </button>
          )}
          {u.ngo_profile && u.ngo_profile.verification_status !== "approved" && (
            <button
              onClick={() => handleVerifyNgo(u.ngo_profile.id, "approved")}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              Approve NGO
            </button>
          )}
          {u.ngo_profile && u.ngo_profile.verification_status === "pending" && (
            <button
              onClick={() => handleVerifyNgo(u.ngo_profile.id, "rejected")}
              className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold"
            >
              Reject NGO
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout title="User & NGO Management">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-600">Role Filter:</label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="">All Roles</option>
            <option value="citizen">Citizens</option>
            <option value="volunteer">Volunteers</option>
            <option value="ngo">NGOs</option>
            <option value="admin">Admins</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <DataTable columns={columns} data={users} emptyMessage="No users found." />
        )}
      </div>
    </DashboardLayout>
  );
}
