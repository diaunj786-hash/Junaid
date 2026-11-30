import React from 'react';
import { 
  Play, 
  Square, 
  MapPin, 
  Battery, 
  BatteryCharging, 
  ShieldCheck, 
  UserCheck, 
  Plus, 
  BookOpen, 
  FileText, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Footprints,
  Calendar
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTracking } from '../../context/TrackingContext';
import { useData } from '../../context/DataContext';
import { formatDistance, formatPKT, formatPKTTimeOnly } from '../../lib/formatters';

interface SalesmanDashboardProps {
  onOpenCustomerCheck: () => void;
  onOpenAddVisit: () => void;
  onOpenDiary: () => void;
  onOpenApplications: () => void;
  onOpenVisits: () => void;
}

export const SalesmanDashboard: React.FC<SalesmanDashboardProps> = ({
  onOpenCustomerCheck,
  onOpenAddVisit,
  onOpenDiary,
  onOpenApplications,
  onOpenVisits,
}) => {
  const { currentUser } = useAuth();
  const {
    activeShift,
    isClockedIn,
    clockIn,
    clockOut,
    lastLocation,
    lastSentAt,
    gpsError,
    batteryInfo,
    isAutoShiftEnabled,
    setIsAutoShiftEnabled,
    isInShiftWindow,
    shiftWindowDescription,
    autoClockNotification,
    dismissAutoClockNotification,
    simulatedShiftHour,
    setSimulatedShiftHour,
  } = useTracking();
  const { visits, applications, diaryEntries } = useData();

  // Filter own data
  const ownVisits = visits.filter((v) => v.salesman_id === currentUser?.id);
  const todayVisits = ownVisits.filter((v) => {
    const vDate = new Date(v.created_at).toDateString();
    return vDate === new Date().toDateString();
  });

  const approvedCount = todayVisits.filter((v) => v.status === 'approved').length;
  const pendingCount = todayVisits.filter((v) => v.status === 'pending').length;
  const rejectedCount = todayVisits.filter((v) => v.status === 'rejected').length;

  const ownApplications = applications.filter((a) => a.salesman_id === currentUser?.id);
  const todayStr = new Date().toISOString().split('T')[0];
  const followUpsDue = diaryEntries.filter(
    (d) => d.salesman_id === currentUser?.id && !d.is_completed && d.follow_up_date && d.follow_up_date <= todayStr
  ).length;

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Auto Clock Notification Toast Banner */}
      {autoClockNotification && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-center justify-between text-xs text-[#006B32] shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00843D] shrink-0" />
            <span className="font-semibold">{autoClockNotification}</span>
          </div>
          <button
            type="button"
            onClick={dismissAutoClockNotification}
            className="text-xs text-emerald-800 hover:text-emerald-950 font-bold px-2 py-0.5 rounded hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Shift & Tracking Status Card */}
      <div className={`p-5 rounded-2xl border transition-all ${
        isClockedIn
          ? 'bg-gradient-to-r from-emerald-900 to-[#006B32] text-white border-[#00843D] shadow-lg shadow-emerald-950/10'
          : 'bg-white text-slate-900 border-slate-200'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`w-2.5 h-2.5 rounded-full ${isClockedIn ? 'bg-amber-300 animate-ping' : 'bg-slate-400'}`} />
              <span className={`text-xs font-bold uppercase tracking-wider ${isClockedIn ? 'text-amber-200' : 'text-slate-500'}`}>
                {isClockedIn ? 'Shift Active · Live GPS Tracking' : 'Shift Inactive · Off Duty'}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                isClockedIn ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
              }`}>
                Shift: 9:00 AM – 10:00 PM
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {currentUser?.full_name}
            </h2>
            <p className={`text-xs ${isClockedIn ? 'text-emerald-100' : 'text-slate-500'}`}>
              Assigned: {currentUser?.team_name || 'Team Islamabad North Alpha'} · Territory Sales
            </p>
          </div>

          {/* Clock In / Out Primary CTA & Auto Switch */}
          <div className="flex items-center gap-3 flex-wrap">
            {isClockedIn ? (
              <button
                type="button"
                onClick={() => clockOut(false)}
                className="py-3 px-6 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" />
                Clock Out (End Shift)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => clockIn(false)}
                className="py-3 px-6 bg-[#00843D] hover:bg-[#006B32] text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Clock In (Start Tracking)
              </button>
            )}
          </div>
        </div>

        {/* Shift Schedule & Auto Clock Status Sub-bar */}
        <div className={`mt-3.5 pt-3 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${
          isClockedIn ? 'border-emerald-700/60 text-emerald-100' : 'border-slate-100 text-slate-600'
        }`}>
          <div className="flex items-center gap-2 flex-wrap">
            <Clock className="w-3.5 h-3.5" />
            <span className="font-semibold">Shift Schedule: 09:00 AM to 10:00 PM PKT</span>
            <span className="text-slate-400">·</span>
            <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
              isInShiftWindow
                ? isClockedIn
                  ? 'bg-emerald-700/80 text-emerald-100'
                  : 'bg-emerald-100 text-[#006B32]'
                : 'bg-amber-100 text-amber-900'
            }`}>
              {isInShiftWindow ? 'Inside Shift Hours' : 'Outside Shift Hours'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium">Auto Clock (9 AM – 10 PM):</span>
            <button
              type="button"
              onClick={() => setIsAutoShiftEnabled(!isAutoShiftEnabled)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                isAutoShiftEnabled
                  ? isClockedIn
                    ? 'bg-white text-[#006B32]'
                    : 'bg-[#00843D] text-white'
                  : isClockedIn
                  ? 'bg-emerald-800 text-emerald-200'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {isAutoShiftEnabled ? 'Auto Clock: ON' : 'Auto Clock: OFF'}
            </button>
          </div>
        </div>

        {/* Live Shift Telemetry Strip */}
        {isClockedIn && (
          <div className="mt-3 pt-3 border-t border-emerald-700/60 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-emerald-200 text-[11px] block">Clocked In At</span>
              <span className="font-bold">{activeShift ? formatPKTTimeOnly(activeShift.clock_in_at) : '—'}</span>
            </div>
            <div>
              <span className="text-emerald-200 text-[11px] block">Distance Walked</span>
              <span className="font-bold flex items-center gap-1">
                <Footprints className="w-3.5 h-3.5" />
                {activeShift ? formatDistance(activeShift.distance_meters) : '0 m'}
              </span>
            </div>
            <div>
              <span className="text-emerald-200 text-[11px] block">Last Breadcrumb Sent</span>
              <span className="font-bold">{lastSentAt ? formatPKTTimeOnly(lastSentAt) : 'Pinging...'}</span>
            </div>
            <div>
              <span className="text-emerald-200 text-[11px] block">Battery & GPS Accuracy</span>
              <span className="font-bold flex items-center gap-1.5">
                {batteryInfo.charging ? <BatteryCharging className="w-3.5 h-3.5 text-amber-300" /> : <Battery className="w-3.5 h-3.5" />}
                {batteryInfo.level != null ? `${Math.round(batteryInfo.level * 100)}%` : 'N/A'}
                <span className="text-[10px] text-emerald-200">
                  (±{lastLocation?.accuracy ? Math.round(lastLocation.accuracy) : 10}m)
                </span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Shift Testing Simulator Strip (Interactive tester for 9 AM / 10 PM shift boundaries) */}
      <div className="p-3 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs shadow-xs">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#00843D] shrink-0" />
          <div>
            <span className="font-bold text-slate-800">Shift Simulator (9 AM – 10 PM Test Controls):</span>
            <p className="text-[11px] text-slate-500">
              {simulatedShiftHour === null
                ? 'Currently tracking live real time (Asia/Karachi PKT)'
                : `Simulating time: ${simulatedShiftHour}:00 (${simulatedShiftHour >= 9 && simulatedShiftHour < 22 ? 'Within Shift' : 'Outside Shift'})`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSimulatedShiftHour(9)}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer ${
              simulatedShiftHour === 9
                ? 'bg-[#00843D] text-white border-[#00843D]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Simulate 9:00 AM (Shift Start)
          </button>
          <button
            type="button"
            onClick={() => setSimulatedShiftHour(14)}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer ${
              simulatedShiftHour === 14
                ? 'bg-[#00843D] text-white border-[#00843D]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Simulate 2:00 PM (Mid Shift)
          </button>
          <button
            type="button"
            onClick={() => setSimulatedShiftHour(22.1)}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer ${
              simulatedShiftHour === 22.1
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Simulate 10:06 PM (Shift End)
          </button>
          {simulatedShiftHour !== null && (
            <button
              type="button"
              onClick={() => setSimulatedShiftHour(null)}
              className="px-2 py-1 text-[11px] font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
            >
              Reset to Real Time
            </button>
          )}
        </div>
      </div>

      {/* GPS Warning if GPS is off or denied */}
      {gpsError && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">GPS Geolocation Notification</p>
            <p className="text-amber-800 text-[11px] mt-0.5">{gpsError}</p>
          </div>
        </div>
      )}

      {/* KPI Overview Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Today's Visits */}
        <div
          onClick={onOpenVisits}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-slate-300 transition-colors"
        >
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Today Visits
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-900">{todayVisits.length}</span>
            <span className="text-xs font-semibold text-[#00843D]">All Doorsteps</span>
          </div>
          <div className="mt-2 text-[10px] text-slate-400 flex gap-2">
            <span className="text-emerald-700 font-semibold">{approvedCount} Appr</span>
            <span className="text-amber-700 font-semibold">{pendingCount} Pend</span>
            <span className="text-red-700 font-semibold">{rejectedCount} Rej</span>
          </div>
        </div>

        {/* Applications */}
        <div
          onClick={onOpenApplications}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-slate-300 transition-colors"
        >
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Applications
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-[#00843D]">{ownApplications.length}</span>
            <span className="text-xs text-slate-400">Total</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Flash Fiber Orders</p>
        </div>

        {/* Follow-ups Due */}
        <div
          onClick={onOpenDiary}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-slate-300 transition-colors"
        >
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Follow-ups Due
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className={`text-2xl font-black ${followUpsDue > 0 ? 'text-amber-600' : 'text-slate-900'}`}>
              {followUpsDue}
            </span>
            <span className="text-xs text-slate-400">Action</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Customer Call Ledger</p>
        </div>

        {/* Distance Walked */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Distance Walked
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-900">
              {activeShift ? (activeShift.distance_meters / 1000).toFixed(2) : '0.00'}
            </span>
            <span className="text-xs text-slate-500">km</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Active Shift Trail</p>
        </div>
      </div>

      {/* Quick Action Touch Hub */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Field Sales Actions
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={onOpenCustomerCheck}
            className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 hover:border-[#00843D] text-left transition-all cursor-pointer group"
          >
            <UserCheck className="w-5 h-5 text-[#00843D] mb-2 group-hover:scale-110 transition-transform" />
            <h4 className="text-xs font-bold text-slate-900">Customer Check</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Repeater vs New Lead</p>
          </button>

          <button
            onClick={onOpenAddVisit}
            className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 hover:border-[#00843D] text-left transition-all cursor-pointer group"
          >
            <Plus className="w-5 h-5 text-[#00843D] mb-2 group-hover:scale-110 transition-transform" />
            <h4 className="text-xs font-bold text-slate-900">Add Visit</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Camera & dHash Proof</p>
          </button>

          <button
            onClick={onOpenDiary}
            className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 hover:border-[#00843D] text-left transition-all cursor-pointer group"
          >
            <BookOpen className="w-5 h-5 text-blue-700 mb-2 group-hover:scale-110 transition-transform" />
            <h4 className="text-xs font-bold text-slate-900">Digital Diary</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Bills & Pipeline</p>
          </button>

          <button
            onClick={onOpenApplications}
            className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 hover:border-[#00843D] text-left transition-all cursor-pointer group"
          >
            <FileText className="w-5 h-5 text-amber-600 mb-2 group-hover:scale-110 transition-transform" />
            <h4 className="text-xs font-bold text-slate-900">Verification Form</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Multi-step Order</p>
          </button>
        </div>
      </div>
    </div>
  );
};
