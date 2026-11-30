import React, { useState } from 'react';
import { 
  LogOut, 
  HelpCircle, 
  Database, 
  UserCheck, 
  Radio, 
  MapPin, 
  ShieldCheck, 
  BookOpen, 
  FileText, 
  Users, 
  Sliders, 
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTracking } from '../../context/TrackingContext';
import { useData } from '../../context/DataContext';

interface HeaderProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenHelp: () => void;
  onOpenSupabaseConfig: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onOpenHelp,
  onOpenSupabaseConfig,
}) => {
  const { currentUser, isDemoMode, logout, switchDemoUser, allProfiles } = useAuth();
  const { isClockedIn } = useTracking();
  const { pendingOfflineCount } = useData();
  const [showSwitchModal, setShowSwitchModal] = useState(false);

  // Define nav links for Zone 2 strictly as 4-5 clean single-line links
  const getNavLinks = () => {
    if (!currentUser) return [];

    if (currentUser.role === 'salesman') {
      return [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'add_visit', label: 'Add Visit' },
        { id: 'visits', label: 'Visit History' },
        { id: 'diary', label: 'Digital Diary' },
        { id: 'applications', label: 'Verification Form' },
      ];
    }

    if (currentUser.role === 'manager') {
      return [
        { id: 'team_dashboard', label: 'Team Dashboard' },
        { id: 'live_map', label: 'Live Map' },
        { id: 'fraud_queue', label: 'Fraud Queue' },
        { id: 'performance', label: 'Performance' },
        { id: 'team_visits', label: 'Team Visits' },
      ];
    }

    // Admin
    return [
      { id: 'admin_dashboard', label: 'Org Dashboard' },
      { id: 'user_management', label: 'Users' },
      { id: 'zones_teams', label: 'Teams & Zones' },
      { id: 'fraud_rules', label: 'Fraud Rules' },
      { id: 'audit_logs', label: 'Audit Logs' },
    ];
  };

  const navLinks = getNavLinks();

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-8 h-16">
            {/* Zone 1: Brand Wordmark (Single element) */}
            <div className="flex items-center gap-3 shrink-0">
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  if (currentUser) {
                    onSelectTab(currentUser.role === 'salesman' ? 'dashboard' : currentUser.role === 'manager' ? 'team_dashboard' : 'admin_dashboard');
                  }
                }}
                className="text-lg font-extrabold tracking-tight text-[#00843D] whitespace-nowrap shrink-0 flex items-center gap-2"
              >
                <span className="w-7 h-7 rounded-lg bg-[#00843D] text-white flex items-center justify-center font-black text-sm">
                  PT
                </span>
                <span className="text-[#17211B]">PTCL</span> KnockTrace
              </a>

              {isDemoMode && (
                <button
                  type="button"
                  onClick={onOpenSupabaseConfig}
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100 transition-colors shrink-0"
                  title="Running in Demo Mode. Click to configure live Supabase credentials."
                >
                  <Database className="w-3 h-3 text-amber-600" />
                  Demo Mode
                </button>
              )}
            </div>

            {/* Zone 2: 4-5 single-line clean navigation links (hidden on mobile, rendered in bottom bar) */}
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
              {navLinks.map((link) => {
                const isActive = currentTab === link.id;
                return (
                  <button
                    key={link.id}
                    onClick={() => onSelectTab(link.id)}
                    className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 cursor-pointer ${
                      isActive
                        ? 'text-[#00843D] font-bold border-b-2 border-[#00843D]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: 1 primary action cluster */}
            <div className="flex items-center gap-3 shrink-0">
              {/* Salesman active tracking indicator */}
              {currentUser?.role === 'salesman' && isClockedIn && (
                <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#006B32] font-semibold bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Tracking Active</span>
                </div>
              )}

              {/* Quick demo switch */}
              {isDemoMode && (
                <button
                  onClick={() => setShowSwitchModal(true)}
                  className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Switch between Salesman, Manager, and Admin roles in Demo Mode"
                >
                  <Users className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Switch Role</span>
                </button>
              )}

              {/* Help button */}
              <button
                onClick={onOpenHelp}
                className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                title="Field operations help & honest limits"
                aria-label="Help and Limits"
              >
                <HelpCircle className="w-4 h-4" />
              </button>

              {/* User profile dropdown / Logout button */}
              {currentUser && (
                <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                  <div className="hidden md:block text-right">
                    <p className="text-xs font-semibold text-slate-900 leading-tight truncate max-w-[140px]">
                      {currentUser.full_name.split(' ')[0]}
                    </p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                      {currentUser.role}
                    </p>
                  </div>
                  <button
                    onClick={logout}
                    className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="Sign Out"
                    aria-label="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Persistent "Tracking Active" banner on mobile while clocked in */}
        {currentUser?.role === 'salesman' && isClockedIn && (
          <div className="sm:hidden bg-[#00843D] text-white px-4 py-1.5 text-xs font-medium flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
              <span>Shift Active · GPS Breadcrumb Tracking On</span>
            </div>
            <button
              onClick={() => onSelectTab('dashboard')}
              className="underline text-[11px] font-semibold"
            >
              View Shift
            </button>
          </div>
        )}
      </header>

      {/* Role Switcher Modal for Demo Mode */}
      {showSwitchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-base font-bold text-slate-900">Demo Role Switcher</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Test the complete application as any worker, manager, or admin
                </p>
              </div>
              <button
                onClick={() => setShowSwitchModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
              {allProfiles.map((p) => {
                const isSelected = p.id === currentUser?.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      switchDemoUser(p.id);
                      setShowSwitchModal(false);
                      // Switch tab to dashboard
                      onSelectTab(p.role === 'salesman' ? 'dashboard' : p.role === 'manager' ? 'team_dashboard' : 'admin_dashboard');
                    }}
                    className={`w-full text-left p-3 rounded-xl border flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'border-[#00843D] bg-emerald-50/60'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{p.full_name}</span>
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          {p.role}
                        </span>
                        {p.status === 'pending' && (
                          <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-1.5 py-0.5 rounded">
                            Pending
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{p.email} · {p.phone}</p>
                    </div>
                    {isSelected && (
                      <span className="text-xs font-bold text-[#00843D]">Active</span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setShowSwitchModal(false)}
              className="w-full py-2.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const MobileBottomNavigation: React.FC<{
  currentTab: string;
  onSelectTab: (tab: string) => void;
}> = ({ currentTab, onSelectTab }) => {
  const { currentUser } = useAuth();
  if (!currentUser) return null;

  const items =
    currentUser.role === 'salesman'
      ? [
          { id: 'dashboard', label: 'Shift', icon: Radio },
          { id: 'customer_check', label: 'Check', icon: UserCheck },
          { id: 'add_visit', label: 'Visit', icon: MapPin },
          { id: 'diary', label: 'Diary', icon: BookOpen },
          { id: 'applications', label: 'Forms', icon: FileText },
        ]
      : currentUser.role === 'manager'
      ? [
          { id: 'team_dashboard', label: 'Team', icon: Radio },
          { id: 'live_map', label: 'Map', icon: MapPin },
          { id: 'fraud_queue', label: 'Fraud', icon: ShieldCheck },
          { id: 'performance', label: 'Perf', icon: FileSpreadsheet },
          { id: 'team_visits', label: 'Visits', icon: BookOpen },
        ]
      : [
          { id: 'admin_dashboard', label: 'Overview', icon: Radio },
          { id: 'user_management', label: 'Users', icon: Users },
          { id: 'zones_teams', label: 'Zones', icon: MapPin },
          { id: 'fraud_rules', label: 'Rules', icon: Sliders },
          { id: 'audit_logs', label: 'Audit', icon: FileText },
        ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200">
      <div className="grid grid-cols-5 items-center h-16 pb-safe">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className="flex flex-col items-center justify-center h-full min-h-[44px] cursor-pointer"
            >
              <Icon
                className={`w-5 h-5 transition-colors ${
                  isActive ? 'text-[#00843D]' : 'text-slate-500'
                }`}
              />
              <span
                className={`text-[10px] font-medium tracking-tight mt-1 ${
                  isActive ? 'text-[#00843D] font-bold' : 'text-slate-500'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
