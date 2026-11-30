import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TrackingProvider } from './context/TrackingContext';
import { DataProvider } from './context/DataContext';
import { Header, MobileBottomNavigation } from './components/common/Header';
import { HelpAndLimitsModal, SupabaseConfigModal } from './components/common/Modals';
import { LandingRoleSelector } from './components/auth/AuthScreens';

// Salesman Components
import { SalesmanDashboard } from './components/salesman/SalesmanDashboard';
import { CustomerCheckModal } from './components/salesman/CustomerCheckModal';
import { AddVisitForm } from './components/salesman/AddVisitForm';
import { VisitHistoryList } from './components/salesman/VisitHistory';
import { DigitalDiary } from './components/salesman/DigitalDiary';
import { ApplicationWizard } from './components/salesman/ApplicationWizard';

// Manager Components
import { ManagerDashboard } from './components/manager/ManagerDashboard';
import { LiveTeamMap } from './components/manager/LiveTeamMap';
import { FraudReviewQueue } from './components/manager/FraudReviewQueue';
import { LocationRouteReplay } from './components/manager/LocationRouteReplay';
import { TeamPerformance } from './components/manager/TeamPerformance';

// Admin Components
import { AdminDashboard } from './components/admin/AdminDashboard';
import { UserManagement } from './components/admin/UserManagement';
import { TeamZoneManagement } from './components/admin/TeamZoneManagement';
import { PackageManagement } from './components/admin/PackageManagement';
import { FraudRulesConfig } from './components/admin/FraudRulesConfig';
import { AuditLogViewer } from './components/admin/AuditLogViewer';

function AppContent() {
  const { currentUser, isLoading, logout } = useAuth();

  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isSupabaseConfigOpen, setIsSupabaseConfigOpen] = useState(false);

  // Customer Check to Add Visit bridge
  const [isCustomerCheckOpen, setIsCustomerCheckOpen] = useState(false);
  const [prefilledCustomer, setPrefilledCustomer] = useState<{
    name: string;
    phone: string;
    address: string;
    area: string;
  } | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F5F7F6] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#00843D] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Loading PTCL KnockTrace...
          </p>
        </div>
      </div>
    );
  }

  // If not logged in, show Landing Role Screen with 3 distinct portals
  if (!currentUser) {
    return (
      <>
        <LandingRoleSelector
          onOpenHelp={() => setIsHelpOpen(true)}
          onOpenSupabaseConfig={() => setIsSupabaseConfigOpen(true)}
        />
        <HelpAndLimitsModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
        <SupabaseConfigModal isOpen={isSupabaseConfigOpen} onClose={() => setIsSupabaseConfigOpen(false)} />
      </>
    );
  }

  // Deactivated protection
  if (currentUser.status === 'deactivated') {
    return (
      <div className="min-h-screen bg-[#F5F7F6] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full text-center space-y-4 border border-red-200 shadow-xl">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto font-bold text-xl">
            ✕
          </div>
          <h2 className="text-lg font-bold text-slate-900">Account Deactivated</h2>
          <p className="text-xs text-slate-600">
            {currentUser.deactivation_reason || 'This account has been deactivated by PTCL Area Management.'}
          </p>
          <button
            onClick={logout}
            className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  // Main App Content by Role
  return (
    <div className="min-h-screen bg-[#F5F7F6] flex flex-col justify-between text-[#17211B]">
      <div>
        <Header
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onOpenHelp={() => setIsHelpOpen(true)}
          onOpenSupabaseConfig={() => setIsSupabaseConfigOpen(true)}
        />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8">
          {/* Salesman Portal Views */}
          {currentUser.role === 'salesman' && (
            <>
              {currentTab === 'dashboard' && (
                <SalesmanDashboard
                  onOpenCustomerCheck={() => setIsCustomerCheckOpen(true)}
                  onOpenAddVisit={() => {
                    setPrefilledCustomer(null);
                    setCurrentTab('add_visit');
                  }}
                  onOpenDiary={() => setCurrentTab('diary')}
                  onOpenApplications={() => setCurrentTab('applications')}
                  onOpenVisits={() => setCurrentTab('visits')}
                />
              )}

              {currentTab === 'customer_check' && (
                <SalesmanDashboard
                  onOpenCustomerCheck={() => setIsCustomerCheckOpen(true)}
                  onOpenAddVisit={() => setCurrentTab('add_visit')}
                  onOpenDiary={() => setCurrentTab('diary')}
                  onOpenApplications={() => setCurrentTab('applications')}
                  onOpenVisits={() => setCurrentTab('visits')}
                />
              )}

              {currentTab === 'add_visit' && (
                <AddVisitForm
                  initialData={prefilledCustomer}
                  onSuccess={(visit) => {
                    setCurrentTab('visits');
                    setPrefilledCustomer(null);
                  }}
                  onCancel={() => {
                    setCurrentTab('dashboard');
                    setPrefilledCustomer(null);
                  }}
                />
              )}

              {currentTab === 'visits' && (
                <VisitHistoryList
                  onLogNewVisit={() => {
                    setPrefilledCustomer(null);
                    setCurrentTab('add_visit');
                  }}
                />
              )}

              {currentTab === 'diary' && <DigitalDiary />}

              {currentTab === 'applications' && (
                <ApplicationWizard
                  onSuccess={() => setCurrentTab('dashboard')}
                  onCancel={() => setCurrentTab('dashboard')}
                />
              )}
            </>
          )}

          {/* Manager Portal Views */}
          {currentUser.role === 'manager' && (
            <>
              {currentTab === 'team_dashboard' && (
                <ManagerDashboard onNavigateTab={setCurrentTab} />
              )}
              {currentTab === 'live_map' && <LiveTeamMap />}
              {currentTab === 'route_replay' && <LocationRouteReplay />}
              {currentTab === 'fraud_queue' && <FraudReviewQueue />}
              {currentTab === 'performance' && <TeamPerformance />}
              {currentTab === 'team_visits' && (
                <VisitHistoryList onLogNewVisit={() => setCurrentTab('team_dashboard')} />
              )}
            </>
          )}

          {/* Admin Portal Views */}
          {currentUser.role === 'admin' && (
            <>
              {currentTab === 'admin_dashboard' && (
                <AdminDashboard onNavigateTab={setCurrentTab} />
              )}
              {currentTab === 'user_management' && <UserManagement />}
              {currentTab === 'zones_teams' && <TeamZoneManagement />}
              {currentTab === 'packages' && <PackageManagement />}
              {currentTab === 'fraud_rules' && <FraudRulesConfig />}
              {currentTab === 'audit_logs' && <AuditLogViewer />}
              {currentTab === 'live_map' && <LiveTeamMap />}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (for touch devices) */}
      <MobileBottomNavigation currentTab={currentTab} onSelectTab={setCurrentTab} />

      {/* Modals */}
      <HelpAndLimitsModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
      <SupabaseConfigModal isOpen={isSupabaseConfigOpen} onClose={() => setIsSupabaseConfigOpen(false)} />
      <CustomerCheckModal
        isOpen={isCustomerCheckOpen}
        onClose={() => setIsCustomerCheckOpen(false)}
        onSelectCustomerForVisit={(data) => {
          setPrefilledCustomer(data);
          setCurrentTab('add_visit');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <TrackingProvider>
        <DataProvider>
          <AppContent />
        </DataProvider>
      </TrackingProvider>
    </AuthProvider>
  );
}
