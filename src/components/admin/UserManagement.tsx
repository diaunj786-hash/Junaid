import React, { useState } from 'react';
import { 
  Users, 
  UserCheck, 
  UserX, 
  Trash2, 
  Shield, 
  Search, 
  Filter, 
  Check, 
  X, 
  Plus, 
  Edit2 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatPKT, normalizePhone } from '../../lib/formatters';
import { Profile, UserRole } from '../../types';

export const UserManagement: React.FC = () => {
  const { 
    allProfiles, 
    teams, 
    approveUser, 
    deactivateUser, 
    softDeleteUser, 
    updateUserRole, 
    signUp 
  } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Deactivate Modal
  const [deactivateTarget, setDeactivateTarget] = useState<Profile | null>(null);
  const [deactivateReason, setDeactivateReason] = useState('');

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<Profile | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  // Role Edit Modal
  const [editingUser, setEditingUser] = useState<Profile | null>(null);
  const [newRole, setNewRole] = useState<UserRole>('salesman');
  const [newTeamId, setNewTeamId] = useState<string>('');

  // Create User Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPhone, setCreatePhone] = useState('');
  const [createRole, setCreateRole] = useState<UserRole>('salesman');
  const [createTeamId, setCreateTeamId] = useState<string>(teams[0]?.id || '');

  const filteredUsers = allProfiles.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q)
      );
    }
    return true;
  });

  const pendingUsers = allProfiles.filter((u) => u.status === 'pending');

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName || !createEmail || !createPhone) return;

    await signUp({
      full_name: createName,
      email: createEmail,
      phone: createPhone,
      role: createRole,
      team_id: createTeamId,
    });

    setIsCreateOpen(false);
    setCreateName('');
    setCreateEmail('');
    setCreatePhone('');
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Top Header Card */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">User & Personnel Management</h2>
          <p className="text-xs text-slate-500">
            Enterprise role assignments, approvals, team rosters, and account deactivation
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="px-3.5 py-2 text-xs font-bold text-white bg-[#00843D] hover:bg-[#006B32] rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Create User Account
        </button>
      </div>

      {/* Pending Account Approvals Banner */}
      {pendingUsers.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-amber-700" />
              Pending Account Approvals ({pendingUsers.length})
            </span>
            <span className="text-[11px] text-amber-800 font-semibold">Requires HQ Authorization</span>
          </div>

          <div className="divide-y divide-amber-200">
            {pendingUsers.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{p.full_name}</span>
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                      {p.role}
                    </span>
                  </div>
                  <span className="text-slate-500 font-mono text-[11px]">
                    {p.email} · {p.phone} · Team: {p.team_name || 'Unassigned'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => approveUser(p.id)}
                  className="px-3.5 py-1.5 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Approve Account
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by name, email, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
        >
          <option value="all">All Roles</option>
          <option value="salesman">Salesman</option>
          <option value="manager">Manager</option>
          <option value="admin">Admin</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
        >
          <option value="all">All Account Statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="deactivated">Deactivated</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">User Details</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Assigned Team</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Registered (PKT)</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5">
                    <strong className="text-slate-900 block text-xs">{user.full_name}</strong>
                    <span className="text-slate-500 text-[11px] font-mono">{user.email} · {user.phone}</span>
                  </td>
                  <td className="p-3.5">
                    <span className="font-bold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {user.role}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-700">
                    {user.team_name || 'HQ / Corporate'}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        user.status === 'active'
                          ? 'bg-emerald-100 text-[#006B32]'
                          : user.status === 'pending'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-red-100 text-red-900'
                      }`}
                    >
                      {user.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-500 text-[11px]">
                    {formatPKT(user.created_at)}
                  </td>
                  <td className="p-3.5 text-right space-x-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUser(user);
                        setNewRole(user.role);
                        setNewTeamId(user.team_id || teams[0]?.id || '');
                      }}
                      className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Edit Role / Team Assignment"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {user.status !== 'deactivated' ? (
                      <button
                        type="button"
                        onClick={() => setDeactivateTarget(user)}
                        className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors"
                        title="Deactivate Account"
                      >
                        <UserX className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => approveUser(user.id)}
                        className="p-1.5 text-[#00843D] hover:bg-emerald-50 rounded-lg transition-colors"
                        title="Reactivate Account"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(user)}
                      className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete User (Soft delete with audit log)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role / Team Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Update Role & Team: {editingUser.full_name}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                >
                  <option value="salesman">Salesman (Field Rep)</option>
                  <option value="manager">Manager (Territory Lead)</option>
                  <option value="admin">Admin (Enterprise HQ)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Field Team</label>
                <select
                  value={newTeamId}
                  onChange={(e) => setNewTeamId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setEditingUser(null)}
                className="flex-1 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await updateUserRole(editingUser.id, newRole, newTeamId);
                  setEditingUser(null);
                }}
                className="flex-1 py-2 text-xs font-bold text-white bg-[#00843D] hover:bg-[#006B32] rounded-xl"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deactivate Modal */}
      {deactivateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Deactivate Account: {deactivateTarget.full_name}
            </h3>
            <p className="text-xs text-slate-600">
              Deactivated users are immediately signed out and blocked from logging into the portal until reactivated.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Deactivation Reason (Mandatory) *
              </label>
              <textarea
                rows={2}
                required
                placeholder="e.g. Disciplinary suspension or employee offboarding..."
                value={deactivateReason}
                onChange={(e) => setDeactivateReason(e.target.value)}
                className="w-full p-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setDeactivateTarget(null)}
                className="flex-1 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!deactivateReason.trim()) return;
                  await deactivateUser(deactivateTarget.id, deactivateReason.trim());
                  setDeactivateTarget(null);
                }}
                disabled={!deactivateReason.trim()}
                className="flex-1 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl disabled:opacity-50"
              >
                Confirm Deactivation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Soft Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Delete User: {deleteTarget.full_name}
            </h3>
            <p className="text-xs text-slate-600">
              This will remove the user profile from active rosters. A permanent deletion audit log entry will be recorded.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reason for Removal (Mandatory) *
              </label>
              <textarea
                rows={2}
                required
                placeholder="e.g. Resigned from PTCL sales force on 30 Oct 2026..."
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                className="w-full p-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!deleteReason.trim()) return;
                  await softDeleteUser(deleteTarget.id, deleteReason.trim());
                  setDeleteTarget(null);
                }}
                disabled={!deleteReason.trim()}
                className="flex-1 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl disabled:opacity-50"
              >
                Confirm Removal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
