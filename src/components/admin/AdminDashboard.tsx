import React from 'react';
import { 
  Building2, 
  Users, 
  MapPin, 
  ShieldAlert, 
  CheckCircle2, 
  TrendingUp, 
  FileText, 
  Package, 
  Sliders 
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Legend 
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

export const AdminDashboard: React.FC<{ onNavigateTab: (tab: string) => void }> = ({ onNavigateTab }) => {
  const { allProfiles, teams } = useAuth();
  const { visits, applications, packages, zones } = useData();

  const totalWorkers = allProfiles.filter((p) => p.role === 'salesman').length;
  const totalManagers = allProfiles.filter((p) => p.role === 'manager').length;
  const totalVisits = visits.length;
  const flaggedVisits = visits.filter((v) => v.trust_score >= 30).length;
  const totalApplications = applications.length;

  // Conversion rate: applications / interested visits
  const interestedVisits = visits.filter((v) => v.outcome === 'Interested').length;
  const conversionRate = interestedVisits > 0 ? Math.round((totalApplications / interestedVisits) * 100) : 0;

  // Team Comparison Chart Data
  const teamComparisonData = teams.map((team) => {
    const teamSalesmen = allProfiles.filter((p) => p.role === 'salesman' && p.team_id === team.id);
    const memberIds = new Set(teamSalesmen.map((m) => m.id));

    const teamVisitCount = visits.filter((v) => memberIds.has(v.salesman_id)).length;
    const teamAppCount = applications.filter((a) => memberIds.has(a.salesman_id)).length;
    const teamFlagCount = visits.filter((v) => memberIds.has(v.salesman_id) && v.trust_score >= 30).length;

    return {
      name: team.name.replace('Team ', ''),
      visits: teamVisitCount,
      applications: teamAppCount,
      flags: teamFlagCount,
    };
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#00843D]">
            PTCL Headquarters Command
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            National Field Sales & Fraud Prevention
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Enterprise analytics across Islamabad, Rawalpindi, and Lahore territories
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigateTab('user_management')}
            className="py-2.5 px-4 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Users className="w-4 h-4" />
            Manage Users
          </button>
          <button
            onClick={() => onNavigateTab('fraud_rules')}
            className="py-2.5 px-4 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Sliders className="w-4 h-4" />
            Configure Rules
          </button>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Total Salesmen</span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{totalWorkers}</span>
          <span className="text-[10px] text-slate-400">{totalManagers} Area Managers</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Active Teams</span>
          <span className="text-2xl font-black text-[#00843D] mt-1 block">{teams.length}</span>
          <span className="text-[10px] text-slate-400">{zones.length} Geofence Zones</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Doorstep Visits</span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{totalVisits}</span>
          <span className="text-[10px] text-emerald-700 font-semibold">dHash Fingerprinted</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Flagged Visits</span>
          <span className="text-2xl font-black text-red-600 mt-1 block">{flaggedVisits}</span>
          <span className="text-[10px] text-red-700 font-semibold">Amber / Red</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Fiber Applications</span>
          <span className="text-2xl font-black text-[#00843D] mt-1 block">{totalApplications}</span>
          <span className="text-[10px] text-slate-400">Verified Forms</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Conversion Rate</span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{conversionRate}%</span>
          <span className="text-[10px] text-emerald-700 font-semibold">Interested to Order</span>
        </div>
      </div>

      {/* Team Comparison Chart */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 shadow-xs">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Cross-Territory Performance Comparison
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Visits, Fiber Orders, and Anomaly Flags by Team</p>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={teamComparisonData}>
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Bar dataKey="visits" name="Doorstep Visits" fill="#00843D" radius={[4, 4, 0, 0]} />
              <Bar dataKey="applications" name="Fiber Orders" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="flags" name="Fraud Flags" fill="#DC2626" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
