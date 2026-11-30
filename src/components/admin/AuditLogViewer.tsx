import React, { useState } from 'react';
import { ShieldCheck, Search, Filter, FileSpreadsheet, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { exportAuditLogsToExcel } from '../../lib/exportExcel';
import { formatPKT } from '../../lib/formatters';

export const AuditLogViewer: React.FC = () => {
  const { auditLogs } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('all');

  const distinctActions = Array.from(new Set(auditLogs.map((l) => l.action))).filter(Boolean);

  const filteredLogs = auditLogs.filter((l) => {
    if (actionFilter !== 'all' && l.action !== actionFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        (l.actor_name && l.actor_name.toLowerCase().includes(q)) ||
        l.action.toLowerCase().includes(q) ||
        l.entity_type.toLowerCase().includes(q) ||
        (l.entity_id && l.entity_id.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">Immutable System Audit Trail</h2>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded flex items-center gap-1">
              <Lock className="w-3 h-3" />
              Append-Only · Tamper Proof
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Cryptographic ledger tracking authentication, location tracking, approvals, role mutations & deletions
          </p>
        </div>

        <button
          onClick={() => exportAuditLogsToExcel(auditLogs)}
          className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
          Export Audit Ledger
        </button>
      </div>

      {/* Filter Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by actor, action, entity..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
        >
          <option value="all">All Action Types</option>
          {distinctActions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Timestamp (PKT)</th>
                <th className="p-3.5">Actor</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Target Entity</th>
                <th className="p-3.5">Payload Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5 text-slate-500 whitespace-nowrap">
                    {formatPKT(log.created_at, true)}
                  </td>
                  <td className="p-3.5">
                    <strong className="text-slate-900 block font-sans text-xs">
                      {log.actor_name || 'System / Anonymous'}
                    </strong>
                    <span className="text-slate-400 uppercase text-[10px]">{log.actor_role}</span>
                  </td>
                  <td className="p-3.5">
                    <span className="font-bold text-[#006B32] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-700">
                    <span className="uppercase text-[10px] text-slate-400 block">{log.entity_type}</span>
                    <span className="font-mono">{log.entity_id || 'N/A'}</span>
                  </td>
                  <td className="p-3.5 text-slate-600 max-w-xs truncate">
                    {log.details ? JSON.stringify(log.details) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
