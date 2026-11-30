import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  DEFAULT_SETTINGS, 
  INITIAL_APPLICATIONS, 
  INITIAL_CUSTOMERS, 
  INITIAL_DIARY_ENTRIES, 
  INITIAL_FRAUD_RULES, 
  INITIAL_PACKAGES, 
  INITIAL_VISITS, 
  INITIAL_ZONES 
} from '../lib/mockData';
import { 
  ApplicationRecord, 
  Customer, 
  DiaryEntry, 
  FraudRule, 
  PackageItem, 
  SystemSettingsConfig, 
  Visit, 
  Zone 
} from '../types';
import { evaluateVisitTrust } from '../lib/fraudEngine';
import { generateRef, normalizeCNIC, normalizePhone } from '../lib/formatters';
import { clearApplicationDraft, enqueueOfflineVisit, getOfflineVisits, removeOfflineVisit } from '../lib/idb';
import { useAuth } from './AuthContext';
import { useTracking } from './TrackingContext';

interface DataContextType {
  visits: Visit[];
  customers: Customer[];
  packages: PackageItem[];
  applications: ApplicationRecord[];
  diaryEntries: DiaryEntry[];
  fraudRules: FraudRule[];
  systemSettings: SystemSettingsConfig;
  zones: Zone[];
  pendingOfflineCount: number;
  
  // Salesman actions
  submitVisit: (visitData: Omit<Visit, 'reference_no' | 'trust_score' | 'trust_label' | 'fraud_reasons' | 'status' | 'created_at'>) => Promise<{ success: boolean; visit: Visit; isDuplicateSubmittal?: boolean }>;
  submitApplication: (appData: Omit<ApplicationRecord, 'reference_no' | 'created_at'>) => Promise<{ success: boolean; application: ApplicationRecord }>;
  replyToVisitExplanation: (visitId: string, reply: string) => Promise<void>;
  
  // Diary actions
  addDiaryEntry: (entry: Omit<DiaryEntry, 'id' | 'salesman_id' | 'created_at'>) => Promise<DiaryEntry>;
  updateDiaryEntry: (id: string, entry: Partial<DiaryEntry>) => Promise<void>;
  deleteDiaryEntry: (id: string) => Promise<void>;
  bulkImportDiaryEntries: (entries: Omit<DiaryEntry, 'id' | 'salesman_id' | 'created_at'>[]) => Promise<number>;
  
  // Customer check
  searchCustomer: (query: string) => { customer: Customer | null; isRepeater: boolean; previousVisits: Visit[] };
  
  // Manager actions
  reviewVisit: (visitId: string, action: 'approved' | 'rejected' | 'explanation_requested' | 'false_alarm' | 'confirmed_fraud', comment?: string) => Promise<void>;
  updateApplicationStatus: (appId: string, status: any, rejectionReason?: string, correctionDetails?: string) => Promise<void>;
  
  // Admin actions
  updateFraudRule: (id: string, updates: Partial<FraudRule>) => Promise<void>;
  updateSystemSettings: (settings: Partial<SystemSettingsConfig>) => Promise<void>;
  savePackage: (pkg: PackageItem) => Promise<void>;
  deletePackage: (id: string) => Promise<void>;
  saveZone: (zone: Zone) => Promise<void>;
  deleteZone: (id: string) => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, addAuditLog } = useAuth();
  const { breadcrumbs } = useTracking();

  const [visits, setVisits] = useState<Visit[]>(() => {
    const saved = localStorage.getItem('ptcl_visits_db');
    return saved ? JSON.parse(saved) : INITIAL_VISITS;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('ptcl_customers_db');
    return saved ? JSON.parse(saved) : INITIAL_CUSTOMERS;
  });

  const [packages, setPackages] = useState<PackageItem[]>(() => {
    const saved = localStorage.getItem('ptcl_packages_db');
    return saved ? JSON.parse(saved) : INITIAL_PACKAGES;
  });

  const [applications, setApplications] = useState<ApplicationRecord[]>(() => {
    const saved = localStorage.getItem('ptcl_applications_db');
    return saved ? JSON.parse(saved) : INITIAL_APPLICATIONS;
  });

  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>(() => {
    const saved = localStorage.getItem('ptcl_diary_db');
    return saved ? JSON.parse(saved) : INITIAL_DIARY_ENTRIES;
  });

  const [fraudRules, setFraudRules] = useState<FraudRule[]>(() => {
    const saved = localStorage.getItem('ptcl_fraud_rules_db');
    return saved ? JSON.parse(saved) : INITIAL_FRAUD_RULES;
  });

  const [systemSettings, setSystemSettings] = useState<SystemSettingsConfig>(() => {
    const saved = localStorage.getItem('ptcl_settings_db');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  const [zones, setZones] = useState<Zone[]>(() => {
    const saved = localStorage.getItem('ptcl_zones_db');
    return saved ? JSON.parse(saved) : INITIAL_ZONES;
  });

  const [pendingOfflineCount, setPendingOfflineCount] = useState<number>(0);

  // Sync to storage
  useEffect(() => {
    localStorage.setItem('ptcl_visits_db', JSON.stringify(visits));
  }, [visits]);

  useEffect(() => {
    localStorage.setItem('ptcl_customers_db', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('ptcl_packages_db', JSON.stringify(packages));
  }, [packages]);

  useEffect(() => {
    localStorage.setItem('ptcl_applications_db', JSON.stringify(applications));
  }, [applications]);

  useEffect(() => {
    localStorage.setItem('ptcl_diary_db', JSON.stringify(diaryEntries));
  }, [diaryEntries]);

  useEffect(() => {
    localStorage.setItem('ptcl_fraud_rules_db', JSON.stringify(fraudRules));
  }, [fraudRules]);

  useEffect(() => {
    localStorage.setItem('ptcl_settings_db', JSON.stringify(systemSettings));
  }, [systemSettings]);

  useEffect(() => {
    localStorage.setItem('ptcl_zones_db', JSON.stringify(zones));
  }, [zones]);

  // Check offline queue count
  useEffect(() => {
    async function checkQueue() {
      const offline = await getOfflineVisits();
      setPendingOfflineCount(offline.length);
    }
    checkQueue();
  }, []);

  // 1. Customer Check (Standardized Phone / CNIC / Name)
  const searchCustomer = (query: string): { customer: Customer | null; isRepeater: boolean; previousVisits: Visit[] } => {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) return { customer: null, isRepeater: false, previousVisits: [] };

    const normPhone = normalizePhone(cleanQuery);
    const normCnic = normalizeCNIC(cleanQuery);

    const found = customers.find((c) => {
      if (normPhone && normalizePhone(c.phone) === normPhone) return true;
      if (normCnic && c.cnic && normalizeCNIC(c.cnic) === normCnic) return true;
      return c.name.toLowerCase().includes(cleanQuery);
    }) || null;

    const matchedVisits = visits.filter((v) => {
      if (normPhone && normalizePhone(v.customer_phone) === normPhone) return true;
      if (found && v.customer_id === found.id) return true;
      return v.customer_name.toLowerCase().includes(cleanQuery);
    });

    const isRepeater = (found && found.total_visits > 1) || matchedVisits.length > 0;

    return {
      customer: found,
      isRepeater: Boolean(isRepeater),
      previousVisits: matchedVisits,
    };
  };

  // 2. Submit Visit (Anti-Double Submit with Pre-generated UUID)
  const submitVisit = async (
    visitData: Omit<Visit, 'reference_no' | 'trust_score' | 'trust_label' | 'fraud_reasons' | 'status' | 'created_at'>
  ): Promise<{ success: boolean; visit: Visit; isDuplicateSubmittal?: boolean }> => {
    // Check if ID already exists (Client UUID anti-double submit rule)
    const existingVisit = visits.find((v) => v.id === visitData.id);
    if (existingVisit) {
      // Exactly one record created, return existing
      return { success: true, visit: existingVisit, isDuplicateSubmittal: true };
    }

    const assignedZone = zones.find((z) => z.id === currentUser?.team_id);

    // Run Fraud Engine
    const evaluation = evaluateVisitTrust({
      visitLat: visitData.lat,
      visitLng: visitData.lng,
      visitAccuracy: visitData.accuracy,
      isMocked: visitData.is_mocked,
      photoHash: visitData.photo_hash,
      hasPhoto: Boolean(visitData.photo_url),
      customerPhone: visitData.customer_phone,
      salesmanId: visitData.salesman_id,
      previousVisits: visits,
      salesmanBreadcrumbs: breadcrumbs.filter((b) => b.user_id === visitData.salesman_id),
      assignedZone,
      aiHint: visitData.ai_hint,
    });

    const referenceNo = generateRef('VIS');
    const newVisit: Visit = {
      ...visitData,
      reference_no: referenceNo,
      trust_score: evaluation.trustScore,
      trust_label: evaluation.trustLabel,
      fraud_reasons: evaluation.reasons,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    // Update or create customer
    const normPhone = normalizePhone(newVisit.customer_phone);
    setCustomers((prev) => {
      const idx = prev.findIndex((c) => normalizePhone(c.phone) === normPhone);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          total_visits: updated[idx].total_visits + 1,
          last_seen_at: newVisit.created_at,
          address: newVisit.customer_address || updated[idx].address,
          area: newVisit.area || updated[idx].area,
        };
        return updated;
      } else {
        const newCust: Customer = {
          id: 'cust-' + Date.now(),
          name: newVisit.customer_name,
          phone: newVisit.customer_phone,
          address: newVisit.customer_address,
          area: newVisit.area,
          total_visits: 1,
          first_seen_at: newVisit.created_at,
          last_seen_at: newVisit.created_at,
        };
        return [newCust, ...prev];
      }
    });

    setVisits((prev) => [newVisit, ...prev]);

    // Handle offline status
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      await enqueueOfflineVisit(newVisit);
      setPendingOfflineCount((c) => c + 1);
    }

    addAuditLog('VISIT_CREATED', 'visit', newVisit.id, {
      reference_no: newVisit.reference_no,
      customer: newVisit.customer_name,
      trust_label: newVisit.trust_label,
      trust_score: newVisit.trust_score,
    });

    return { success: true, visit: newVisit };
  };

  // 3. Application Verification Form Submit
  const submitApplication = async (
    appData: Omit<ApplicationRecord, 'reference_no' | 'created_at'>
  ): Promise<{ success: boolean; application: ApplicationRecord }> => {
    // Unique ID check
    const existing = applications.find((a) => a.id === appData.id);
    if (existing) {
      return { success: true, application: existing };
    }

    const referenceNo = generateRef('APP');
    const newApp: ApplicationRecord = {
      ...appData,
      reference_no: referenceNo,
      status: 'Submitted',
      created_at: new Date().toISOString(),
    };

    setApplications((prev) => [newApp, ...prev]);

    // Clear local auto-save draft once successfully submitted
    if (currentUser) {
      await clearApplicationDraft(currentUser.id);
    }

    addAuditLog('APPLICATION_SUBMITTED', 'application', newApp.id, {
      reference_no: newApp.reference_no,
      customer: newApp.customer_name,
      package: newApp.packageName,
    });

    return { success: true, application: newApp };
  };

  // 4. Explanation Reply by Salesman
  const replyToVisitExplanation = async (visitId: string, reply: string) => {
    setVisits((prev) =>
      prev.map((v) => {
        if (v.id === visitId) {
          return {
            ...v,
            salesman_reply: reply.trim(),
            updated_at: new Date().toISOString(),
          };
        }
        return v;
      })
    );
    addAuditLog('VISIT_EXPLANATION_REPLIED', 'visit', visitId, { reply });
  };

  // 5. Manager Review Actions
  const reviewVisit = async (
    visitId: string,
    action: 'approved' | 'rejected' | 'explanation_requested' | 'false_alarm' | 'confirmed_fraud',
    comment?: string
  ) => {
    setVisits((prev) =>
      prev.map((v) => {
        if (v.id === visitId) {
          return {
            ...v,
            status: action,
            reviewed_by: currentUser?.id,
            reviewed_by_name: currentUser?.full_name,
            reviewed_at: new Date().toISOString(),
            manager_comment: comment || v.manager_comment,
            updated_at: new Date().toISOString(),
          };
        }
        return v;
      })
    );

    addAuditLog('VISIT_REVIEWED', 'visit', visitId, { action, comment });
  };

  // 6. Update Application Status
  const updateApplicationStatus = async (
    appId: string,
    status: any,
    rejectionReason?: string,
    correctionDetails?: string
  ) => {
    setApplications((prev) =>
      prev.map((a) => {
        if (a.id === appId) {
          return {
            ...a,
            status,
            rejection_reason: rejectionReason || a.rejection_reason,
            correction_details: correctionDetails || a.correction_details,
            updated_at: new Date().toISOString(),
          };
        }
        return a;
      })
    );

    addAuditLog('APPLICATION_STATUS_UPDATED', 'application', appId, { status });
  };

  // 7. Diary Actions
  const addDiaryEntry = async (entry: Omit<DiaryEntry, 'id' | 'salesman_id' | 'created_at'>): Promise<DiaryEntry> => {
    const newEntry: DiaryEntry = {
      ...entry,
      id: 'diary-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      salesman_id: currentUser?.id || 'sales-1',
      created_at: new Date().toISOString(),
    };

    setDiaryEntries((prev) => [newEntry, ...prev]);
    addAuditLog('DIARY_ENTRY_CREATED', 'diary', newEntry.id, { customer: newEntry.customer_name });
    return newEntry;
  };

  const updateDiaryEntry = async (id: string, entry: Partial<DiaryEntry>) => {
    setDiaryEntries((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...entry } : d))
    );
    addAuditLog('DIARY_ENTRY_UPDATED', 'diary', id);
  };

  const deleteDiaryEntry = async (id: string) => {
    setDiaryEntries((prev) => prev.filter((d) => d.id !== id));
    addAuditLog('DIARY_ENTRY_DELETED', 'diary', id);
  };

  const bulkImportDiaryEntries = async (entries: Omit<DiaryEntry, 'id' | 'salesman_id' | 'created_at'>[]): Promise<number> => {
    const newItems: DiaryEntry[] = entries.map((e) => ({
      ...e,
      id: 'diary-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      salesman_id: currentUser?.id || 'sales-1',
      created_at: new Date().toISOString(),
    }));

    setDiaryEntries((prev) => [...newItems, ...prev]);
    addAuditLog('DIARY_BULK_IMPORTED', 'diary', undefined, { count: newItems.length });
    return newItems.length;
  };

  // 8. Admin Controls
  const updateFraudRule = async (id: string, updates: Partial<FraudRule>) => {
    setFraudRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
    );
    addAuditLog('FRAUD_RULE_UPDATED', 'fraud_rule', id, updates);
  };

  const updateSystemSettings = async (settings: Partial<SystemSettingsConfig>) => {
    setSystemSettings((prev) => ({ ...prev, ...settings }));
    addAuditLog('SYSTEM_SETTINGS_UPDATED', 'system_settings', undefined, settings);
  };

  const savePackage = async (pkg: PackageItem) => {
    setPackages((prev) => {
      const idx = prev.findIndex((p) => p.id === pkg.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = pkg;
        return updated;
      }
      return [...prev, pkg];
    });
    addAuditLog('PACKAGE_SAVED', 'package', pkg.id, { name: pkg.name });
  };

  const deletePackage = async (id: string) => {
    setPackages((prev) => prev.filter((p) => p.id !== id));
    addAuditLog('PACKAGE_DELETED', 'package', id);
  };

  const saveZone = async (zone: Zone) => {
    setZones((prev) => {
      const idx = prev.findIndex((z) => z.id === zone.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = zone;
        return updated;
      }
      return [...prev, zone];
    });
    addAuditLog('ZONE_SAVED', 'zone', zone.id, { name: zone.name });
  };

  const deleteZone = async (id: string) => {
    setZones((prev) => prev.filter((z) => z.id !== id));
    addAuditLog('ZONE_DELETED', 'zone', id);
  };

  return (
    <DataContext.Provider
      value={{
        visits,
        customers,
        packages,
        applications,
        diaryEntries,
        fraudRules,
        systemSettings,
        zones,
        pendingOfflineCount,
        submitVisit,
        submitApplication,
        replyToVisitExplanation,
        addDiaryEntry,
        updateDiaryEntry,
        deleteDiaryEntry,
        bulkImportDiaryEntries,
        searchCustomer,
        reviewVisit,
        updateApplicationStatus,
        updateFraudRule,
        updateSystemSettings,
        savePackage,
        deletePackage,
        saveZone,
        deleteZone,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
