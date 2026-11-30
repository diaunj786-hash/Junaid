import React from 'react';
import { 
  Users, 
  MapPin, 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  FileText, 
  TrendingUp, 
  AlertTriangle,
  ArrowRight,
  BookOpen
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useTracking } from '../../context/TrackingContext';
import { useData } from '../../context/DataContext';
import { formatPKT } from '../../lib/formatters';

interface ManagerDashboardProps {
  onNavigateTab: (tab: string) => void;
}

const OUTCOME_COLORS: Record<string, string> = {
  Interested: '#00843D',
  'Come back later': '#F59E0B',
  'Already has PTCL': '#3B82F6',
  'Not interested': '#64748B',
  'No answer': '#94A3B8',
};

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({ onNavigateTab }) => {
  const { currentUser, allProfiles, currentTeam } = useAuth();
  const { allShifts } = useTracking();
  const { visits, applications, diaryEntries } = useData();

  // Manager sees ONLY own team members
  const teamMembers = allProfiles.filter(
    (p) => p.role === 'salesman' && p.team_id === currentUser?.team_id
  );
  const teamMemberIds = new Set(teamMembers.map((m) => m.id));

  // Team Visits
  const teamVisits = visits.filter((v) => teamMemberIds.has(v.salesman_id));
  const todayVisits = teamVisits.filter((v) => {
    return new Date(v.created_at).toDateString() === new Date().toDateString();
  });

  // Workers clocked in
  const clockedInWorkers = teamMembers.filter((m) =>
    allShifts.some((s) => s.user_id === m.id && s.is_active)
  );

  // Status breakdowns
  const pendingReviews = teamVisits.filter((v) => v.status === 'pending').length;
  const flaggedVisits = teamVisits.filter((v) => v.trust_score >= 30).length;
  const approvedVisits = teamVisits.filter((v) => v.status === 'approved').length;
  const rejectedVisits = teamVisits.filter((v) => v.status === 'rejected').length;

  // Applications
  const teamApplications = applications.filter((a) => teamMemberIds.has(a.salesman_id));

  // Chart 1: Visits per worker
  const workerVisitsData = teamMembers.map((m) => {
    const count = teamVisits.filter((v) => v.salesman_id === m.id).length;
    return {
      name: m.full_name.split(' ')[0],
      visits: count,
    };
  });

  // Chart 2: Outcomes Breakdown
  const outcomeCounts: Record<string, number> = {};
  teamVisits.forEach((v) => {
    outcomeCounts[v.outcome] = (outcomeCounts[v.outcome] || 0) + 1;
  });
  const outcomePieData = Object.keys(outcomeCounts).map((key) => ({
    name: key,
    value: outcomeCounts[key],
  }));

  // Chart 3: Flags by Category
  const flagCategories: Record<string, number> = {};
  teamVisits.forEach((v) => {
    v.fraud_reasons.forEach((r) => {
      flagCategories[r.title] = (flagCategories[r.title] || 0) + 1;
    });
  });
  const flagBarData = Object.keys(flagCategories).map((title) => ({
    category: title.slice(0, 18) + '...',
    fullTitle: title,
    count: flagCategories[title],
  }));

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Welcome Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#00843D]">
            Territory Command Center
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {currentTeam?.name || 'Islamabad North Alpha'} · Manager Hub
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Area Manager: {currentUser?.full_name} · Real-time team field oversight
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigateTab('live_map')}
            className="py-2.5 px-4 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
            Launch Live Map
          </button>
          <button
            onClick={() => onNavigateTab('fraud_queue')}
            className="py-2.5 px-4 bg-amber-500 text-white rounded-xl text-xs font-bold hover:bg-amber-600 transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            Review Queue ({pendingReviews})
          </button>
        </div>
      </div>

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 block">Today Visits</span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{todayVisits.length}</span>
          <span className="text-[10px] text-emerald-700 font-semibold">{approvedVisits} Approved</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 block">Workers on Shift</span>
          <span className="text-2xl font-black text-[#00843D] mt-1 block">
            {clockedInWorkers.length} / {teamMembers.length}
          </span>
          <span className="text-[10px] text-slate-400">Clocked In</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 block">Pending Reviews</span>
          <span className={`text-2xl font-black mt-1 block ${pendingReviews > 0 ? 'text-amber-600' : 'text-slate-900'}`}>
            {pendingReviews}
          </span>
          <span className="text-[10px] text-amber-700 font-semibold">Requires Decision</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 block">Flagged Visits</span>
          <span className="text-2xl font-black text-red-600 mt-1 block">{flaggedVisits}</span>
          <span className="text-[10px] text-red-700 font-semibold">Amber / Red</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 block">Applications</span>
          <span className="text-2xl font-black text-[#00843D] mt-1 block">{teamApplications.length}</span>
          <span className="text-[10px] text-slate-400">Fiber Orders</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 block">Rejected Visits</span>
          <span className="text-2xl font-black text-slate-600 mt-1 block">{rejectedVisits}</span>
          <span className="text-[10px] text-slate-400">With Reasons</span>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: Visits per Worker */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Visits per Sales Representative
            </h3>
            <span className="text-xs font-bold text-[#00843D]">{teamVisits.length} Total</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workerVisitsData}>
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
                <Bar dataKey="visits" fill="#00843D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Customer Outcomes Pie */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Doorstep Outcome Distribution
            </h3>
            <span className="text-xs font-bold text-slate-700">{outcomePieData.length} Categories</span>
          </div>
          <div className="h-64 w-full flex items-center justify-center">
            {outcomePieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={outcomePieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }: any) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    labelLine={false}
                  >
                    {outcomePieData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={OUTCOME_COLORS[entry.name] || '#64748B'}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400">No visits logged yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Chart 3: Anomaly & Fraud Flags by Category */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Detected Fraud Flags by Category
          </h3>
          <span className="text-xs font-bold text-red-600">
            {Object.values(flagCategories).reduce((a, b) => a + b, 0)} Total Flags
          </span>
        </div>
        <div className="h-56 w-full">
          {flagBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={flagBarData} layout="vertical">
                <XAxis type="number" stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <YAxis dataKey="category" type="category" stroke="#94a3b8" fontSize={11} width={130} />
                <Tooltip
                  formatter={(val: any, name: any, item: any) => [val, item.payload.fullTitle]}
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#DC2626" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              No anomalies flagged in this period
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
