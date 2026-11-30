import React, { createContext, useContext, useEffect, useState } from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { 
  INITIAL_AUDIT_LOGS, 
  INITIAL_PROFILES, 
  INITIAL_TEAMS 
} from '../lib/mockData';
import { AccountStatus, AuditLogItem, Profile, Team, UserRole } from '../types';

interface AuthContextType {
  currentUser: Profile | null;
  currentTeam: Team | null;
  allProfiles: Profile[];
  teams: Team[];
  auditLogs: AuditLogItem[];
  isDemoMode: boolean;
  isLoading: boolean;
  login: (email: string, role: UserRole) => Promise<{ success: boolean; error?: string; status?: AccountStatus }>;
  signUp: (data: { full_name: string; phone: string; email: string; role: UserRole; team_id?: string }) => Promise<{ success: boolean; error?: string; status: AccountStatus }>;
  bootstrapFirstAdmin: (data: { full_name: string; phone: string; email: string; setupCode: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  switchDemoUser: (profileId: string) => void;
  approveUser: (profileId: string) => Promise<void>;
  deactivateUser: (profileId: string, reason: string) => Promise<void>;
  softDeleteUser: (profileId: string, reason: string) => Promise<void>;
  updateUserRole: (profileId: string, newRole: UserRole, newTeamId?: string) => Promise<void>;
  addAuditLog: (action: string, entityType: string, entityId?: string, details?: any) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const FIRST_ADMIN_SECRET = 'PTCL-ADMIN-FIRST-SETUP-2026';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDemoMode] = useState<boolean>(!isSupabaseConfigured());
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [allProfiles, setAllProfiles] = useState<Profile[]>(() => {
    const saved = localStorage.getItem('ptcl_profiles_db');
    return saved ? JSON.parse(saved) : INITIAL_PROFILES;
  });
  const [teams, setTeams] = useState<Team[]>(() => {
    const saved = localStorage.getItem('ptcl_teams_db');
    return saved ? JSON.parse(saved) : INITIAL_TEAMS;
  });
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(() => {
    const saved = localStorage.getItem('ptcl_audit_db');
    return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
  });
  const [isLoading, setIsLoading] = useState(true);

  // Sync state to localStorage for persistence
  useEffect(() => {
    localStorage.setItem('ptcl_profiles_db', JSON.stringify(allProfiles));
  }, [allProfiles]);

  useEffect(() => {
    localStorage.setItem('ptcl_teams_db', JSON.stringify(teams));
  }, [teams]);

  useEffect(() => {
    localStorage.setItem('ptcl_audit_db', JSON.stringify(auditLogs));
  }, [auditLogs]);

  // Initial load
  useEffect(() => {
    const savedUserId = localStorage.getItem('ptcl_active_user_id');
    if (savedUserId) {
      const found = allProfiles.find((p) => p.id === savedUserId);
      if (found) {
        if (found.status === 'deactivated') {
          localStorage.removeItem('ptcl_active_user_id');
          setCurrentUser(null);
        } else {
          setCurrentUser(found);
        }
      }
    }
    setIsLoading(false);
  }, [allProfiles]);

  const addAuditLog = (action: string, entityType: string, entityId?: string, details?: any) => {
    const newLog: AuditLogItem = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      actor_id: currentUser?.id,
      actor_name: currentUser?.full_name || 'System / Guest',
      actor_role: currentUser?.role || 'system',
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
      created_at: new Date().toISOString(),
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  const login = async (email: string, expectedRole: UserRole): Promise<{ success: boolean; error?: string; status?: AccountStatus }> => {
    const trimmed = email.trim().toLowerCase();
    const user = allProfiles.find((p) => p.email.toLowerCase() === trimmed);

    if (!user) {
      return { success: false, error: 'No account registered with this email address for PTCL KnockTrace.' };
    }

    if (user.role !== expectedRole) {
      return { 
        success: false, 
        error: `Account role mismatch: This account is registered as '${user.role.toUpperCase()}'. Please use the ${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Portal.` 
      };
    }

    if (user.status === 'deactivated') {
      return { 
        success: false, 
        status: 'deactivated', 
        error: `Account deactivated: ${user.deactivation_reason || 'Please contact PTCL Area Operations Admin.'}` 
      };
    }

    if (user.status === 'pending') {
      return { 
        success: false, 
        status: 'pending', 
        error: user.role === 'salesman' 
          ? 'Account Pending Approval: Your Area Manager or Admin must activate your account before you can clock in.' 
          : 'Account Pending Approval: An existing Admin must verify your credentials.' 
      };
    }

    setCurrentUser(user);
    localStorage.setItem('ptcl_active_user_id', user.id);
    addAuditLog('USER_LOGIN', 'profile', user.id, { role: user.role, email: user.email });
    return { success: true, status: user.status };
  };

  const signUp = async (data: {
    full_name: string;
    phone: string;
    email: string;
    role: UserRole;
    team_id?: string;
  }): Promise<{ success: boolean; error?: string; status: AccountStatus }> => {
    const emailExists = allProfiles.some((p) => p.email.toLowerCase() === data.email.toLowerCase().trim());
    if (emailExists) {
      return { success: false, error: 'An account with this email already exists.', status: 'pending' };
    }

    // Role approval rule: Salesman and Manager and Admin start in "pending" status
    const assignedTeam = teams.find((t) => t.id === data.team_id) || teams[0];
    const newProfile: Profile = {
      id: 'usr-' + Date.now(),
      email: data.email.trim().toLowerCase(),
      full_name: data.full_name.trim(),
      phone: data.phone.trim(),
      role: data.role,
      status: 'pending', // Pending approval
      team_id: assignedTeam?.id,
      team_name: assignedTeam?.name,
      created_at: new Date().toISOString(),
    };

    setAllProfiles((prev) => [...prev, newProfile]);
    addAuditLog('USER_SIGNUP', 'profile', newProfile.id, { role: newProfile.role, name: newProfile.full_name });

    return { 
      success: true, 
      status: 'pending',
    };
  };

  const bootstrapFirstAdmin = async (data: {
    full_name: string;
    phone: string;
    email: string;
    setupCode: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (data.setupCode.trim() !== FIRST_ADMIN_SECRET) {
      return { success: false, error: 'Invalid one-time master setup code. Access rejected.' };
    }

    const newAdmin: Profile = {
      id: 'admin-' + Date.now(),
      email: data.email.trim().toLowerCase(),
      full_name: data.full_name.trim(),
      phone: data.phone.trim(),
      role: 'admin',
      status: 'active', // First admin auto-activated via master setup code
      created_at: new Date().toISOString(),
    };

    setAllProfiles((prev) => [newAdmin, ...prev]);
    setCurrentUser(newAdmin);
    localStorage.setItem('ptcl_active_user_id', newAdmin.id);
    addAuditLog('FIRST_ADMIN_BOOTSTRAP', 'profile', newAdmin.id, { email: newAdmin.email });
    return { success: true };
  };

  const logout = async () => {
    if (currentUser) {
      addAuditLog('USER_LOGOUT', 'profile', currentUser.id, { email: currentUser.email });
    }
    localStorage.removeItem('ptcl_active_user_id');
    setCurrentUser(null);
  };

  const switchDemoUser = (profileId: string) => {
    const user = allProfiles.find((p) => p.id === profileId);
    if (user) {
      setCurrentUser(user);
      localStorage.setItem('ptcl_active_user_id', user.id);
      addAuditLog('DEMO_ROLE_SWITCH', 'profile', user.id, { role: user.role });
    }
  };

  const approveUser = async (profileId: string) => {
    setAllProfiles((prev) =>
      prev.map((p) => {
        if (p.id === profileId) {
          return {
            ...p,
            status: 'active',
            approved_by: currentUser?.id,
            approved_at: new Date().toISOString(),
          };
        }
        return p;
      })
    );
    addAuditLog('USER_APPROVED', 'profile', profileId, { approved_by: currentUser?.full_name });
  };

  const deactivateUser = async (profileId: string, reason: string) => {
    setAllProfiles((prev) =>
      prev.map((p) => {
        if (p.id === profileId) {
          return {
            ...p,
            status: 'deactivated',
            deactivation_reason: reason,
            deactivated_at: new Date().toISOString(),
          };
        }
        return p;
      })
    );
    addAuditLog('USER_DEACTIVATED', 'profile', profileId, { reason, deactivated_by: currentUser?.full_name });
  };

  const softDeleteUser = async (profileId: string, reason: string) => {
    setAllProfiles((prev) => prev.filter((p) => p.id !== profileId));
    if (currentUser?.id === profileId) {
      logout();
    }
    addAuditLog('USER_DELETED', 'profile', profileId, { reason, deleted_by: currentUser?.full_name });
  };

  const updateUserRole = async (profileId: string, newRole: UserRole, newTeamId?: string) => {
    const targetTeam = teams.find((t) => t.id === newTeamId);
    setAllProfiles((prev) =>
      prev.map((p) => {
        if (p.id === profileId) {
          return {
            ...p,
            role: newRole,
            team_id: newTeamId || p.team_id,
            team_name: targetTeam ? targetTeam.name : p.team_name,
          };
        }
        return p;
      })
    );
    addAuditLog('USER_ROLE_CHANGED', 'profile', profileId, { newRole, newTeam: targetTeam?.name });
  };

  const currentTeam = teams.find((t) => t.id === currentUser?.team_id) || null;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        currentTeam,
        allProfiles,
        teams,
        auditLogs,
        isDemoMode,
        isLoading,
        login,
        signUp,
        bootstrapFirstAdmin,
        logout,
        switchDemoUser,
        approveUser,
        deactivateUser,
        softDeleteUser,
        updateUserRole,
        addAuditLog,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
