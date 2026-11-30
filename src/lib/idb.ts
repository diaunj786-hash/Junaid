import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { ApplicationRecord, DiaryEntry, Shift, Visit } from '../types';

interface KnockTraceDB extends DBSchema {
  draft_applications: {
    key: string;
    value: Partial<ApplicationRecord> & { savedAt: number };
  };
  offline_visits: {
    key: string;
    value: Visit;
    indexes: { 'by-date': string };
  };
  offline_applications: {
    key: string;
    value: ApplicationRecord;
  };
  local_diary: {
    key: string;
    value: DiaryEntry;
  };
  active_shift: {
    key: string;
    value: Shift;
  };
}

const DB_NAME = 'ptcl-knocktrace-v1';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<KnockTraceDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<KnockTraceDB>> {
  if (!dbPromise) {
    dbPromise = openDB<KnockTraceDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('draft_applications')) {
          db.createObjectStore('draft_applications');
        }
        if (!db.objectStoreNames.contains('offline_visits')) {
          const store = db.createObjectStore('offline_visits', { keyPath: 'id' });
          store.createIndex('by-date', 'created_at');
        }
        if (!db.objectStoreNames.contains('offline_applications')) {
          db.createObjectStore('offline_applications', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('local_diary')) {
          db.createObjectStore('local_diary', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('active_shift')) {
          db.createObjectStore('active_shift');
        }
      },
    });
  }
  return dbPromise;
}

// 1. Application Draft Autosave & Restore
export async function saveApplicationDraft(userId: string, data: Partial<ApplicationRecord>): Promise<void> {
  const db = await getDB();
  await db.put('draft_applications', { ...data, savedAt: Date.now() }, `draft_${userId}`);
}

export async function getApplicationDraft(userId: string): Promise<(Partial<ApplicationRecord> & { savedAt: number }) | undefined> {
  const db = await getDB();
  return db.get('draft_applications', `draft_${userId}`);
}

export async function clearApplicationDraft(userId: string): Promise<void> {
  const db = await getDB();
  await db.delete('draft_applications', `draft_${userId}`);
}

// 2. Offline Visit Queue
export async function enqueueOfflineVisit(visit: Visit): Promise<void> {
  const db = await getDB();
  await db.put('offline_visits', visit);
}

export async function getOfflineVisits(): Promise<Visit[]> {
  const db = await getDB();
  return db.getAll('offline_visits');
}

export async function removeOfflineVisit(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('offline_visits', id);
}

// 3. Offline Application Queue
export async function enqueueOfflineApplication(app: ApplicationRecord): Promise<void> {
  const db = await getDB();
  await db.put('offline_applications', app);
}

export async function getOfflineApplications(): Promise<ApplicationRecord[]> {
  const db = await getDB();
  return db.getAll('offline_applications');
}

export async function removeOfflineApplication(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('offline_applications', id);
}

// 4. Active Shift State in IndexedDB
export async function saveLocalShift(shift: Shift): Promise<void> {
  const db = await getDB();
  await db.put('active_shift', shift, 'current');
}

export async function getLocalShift(): Promise<Shift | undefined> {
  const db = await getDB();
  return db.get('active_shift', 'current');
}

export async function clearLocalShift(): Promise<void> {
  const db = await getDB();
  await db.delete('active_shift', 'current');
}
