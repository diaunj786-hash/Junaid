import React, { useState } from 'react';
import { 
  Users, 
  FileSpreadsheet, 
  Check, 
  X, 
  UserPlus, 
  Filter, 
  Search, 
  Clock, 
  MapPin, 
  Battery, 
  Footprints 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTracking } from '../../context/TrackingContext';
import { useData } from '../../context/DataContext';
import { exportPerformanceToExcel } from '../../lib/exportExcel';
import { formatDistance, formatPKT, formatPKTTimeOnly } from '../../lib/formatters';
import { WorkerLiveStatus } from '../../types';

export const TeamPerformance: React.FC = () => {
  const { currentUser, allProfiles, approveUser, currentTeam } = useAuth();
  const { allShifts, breadcrumbs } = useTracking();
  const { visits, applications, systemSettings } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Team salesmen
  const teamMembers = allProfiles.filter(
    (p) => p.role === 'salesman' && p.team_id === currentUser?.team_id
  );

  // Pending salesman applicants for this team
  const pendingApplicants = allProfiles.filter(
    (p) => p.role === 'salesman' && p.status === 'pending' && p.team_id === currentUser?.team_id
  );

  const silentThreshold = systemSettings.silent_worker_threshold_minutes || 5;

  const performanceRows: WorkerLiveStatus[] = teamMembers.map((member) => {
    const shift = allShifts.find((s) => s.user_id === member.id && s.is_active);
    const userPoints = breadcrumbs
      .filter((b) => b.user_id === member.id)
      .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());
    const lastPoint = userPoints[0];

    const todayCount = visits.filter(
      (v) => v.salesman_id === member.id && new Date(v.created_at).toDateString() === new Date().toDateString()
    ).length;

    let status: 'Active' | 'Silent' | 'Offline' = 'Offline';
    let minutesSinceLastUpdate = 0;

    if (shift && lastPoint) {
      minutesSinceLastUpdate = Math.round((Date.now() - new Date(lastPoint.recorded_at).getTime()) / (60 * 1000));
      status = minutesSinceLastUpdate <= silentThreshold ? 'Active' : 'Silent';
    } else if (shift) {
      status = 'Silent';
    }

    return {
      profile: member,
      shift,
      lastPoint,
      status,
      minutesSinceLastUpdate,
      todayVisitsCount: todayCount,
    };
  });

  const filteredRows = performanceRows.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return r.profile.full_name.toLowerCase().includes(q) || r.profile.phone.includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Top Header Card */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Team Sales Performance & Field Attendance</h2>
          <p className="text-xs text-slate-500">
            {currentTeam?.name || 'Islamabad North Alpha'} · {teamMembers.length} active sales representatives
          </p>
        </div>

        <button
          onClick={() => exportPerformanceToExcel(performanceRows, `PTCL_Performance_${currentTeam?.name || 'Team'}.xlsx`)}
          className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
          Export Performance Report
        </button>
      </div>

      {/* Pending Account Approvals for Manager */}
      {pendingApplicants.length > 0 && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#006B32] flex items-center gap-1.5">
              <UserPlus className="w-4 h-4" />
              Pending Salesman Account Registrations ({pendingApplicants.length})
            </span>
            <span className="text-[11px] text-[#006B32]">Action required by Area Manager</span>
          </div>

          <div className="divide-y divide-emerald-200/60">
            {pendingApplicants.map((applicant) => (
              <div key={applicant.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-slate-900 block">{applicant.full_name}</span>
                  <span className="text-slate-500 font-mono text-[11px]">
                    {applicant.email} · {applicant.phone}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => approveUser(applicant.id)}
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
            placeholder="Search representative..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
        >
          <option value="all">All Shift States</option>
          <option value="Active">Active (Live GPS)</option>
          <option value="Silent">Silent (&gt;5m silence)</option>
          <option value="Offline">Offline</option>
        </select>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Representative</th>
                <th className="p-3.5">Shift Status</th>
                <th className="p-3.5">Clock In/Out</th>
                <th className="p-3.5 text-center">Today Visits</th>
                <th className="p-3.5 text-center">Distance</th>
                <th className="p-3.5">Last GPS Ping</th>
                <th className="p-3.5">Battery</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row) => {
                const userVisits = visits.filter((v) => v.salesman_id === row.profile.id);
                const approvedCount = userVisits.filter((v) => v.status === 'approved').length;
                const flaggedCount = userVisits.filter((v) => v.trust_score >= 30).length;

                return (
                  <tr key={row.profile.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5">
                      <strong className="text-slate-900 block text-xs">{row.profile.full_name}</strong>
                      <span className="text-[11px] font-mono text-slate-500">{row.profile.phone}</span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          row.status === 'Active'
                            ? 'bg-emerald-100 text-[#006B32]'
                            : row.status === 'Silent'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600">
                      {row.shift ? (
                        <div>
                          <span className="font-semibold text-slate-800">
                            In: {formatPKTTimeOnly(row.shift.clock_in_at)}
                          </span>
                          {row.shift.clock_out_at && (
                            <span className="block text-[10px] text-slate-400">
                              Out: {formatPKTTimeOnly(row.shift.clock_out_at)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">Not clocked in</span>
                      )}
                    </td>
                    <td className="p-3.5 text-center font-bold text-slate-900">
                      <span>{row.todayVisitsCount}</span>
                      <div className="text-[10px] font-normal text-slate-400">
                        {approvedCount} Appr · {flaggedCount} Flagged
                      </div>
                    </td>
                    <td className="p-3.5 text-center font-bold text-slate-800">
                      {row.shift ? formatDistance(row.shift.distance_meters) : '0 m'}
                    </td>
                    <td className="p-3.5 text-slate-600">
                      {row.lastPoint ? (
                        <div>
                          <span>{formatPKTTimeOnly(row.lastPoint.recorded_at)}</span>
                          <span className="text-[10px] text-slate-400 block">
                            ±{Math.round(row.lastPoint.accuracy)}m lock
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      {row.lastPoint?.battery_level != null ? (
                        <span className="font-mono text-slate-700">
                          {Math.round(row.lastPoint.battery_level * 100)}%
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
