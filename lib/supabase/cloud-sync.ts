'use client';

import { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseBrowserClient, isSupabaseConfigured } from './client';

export type CloudModuleKey =
  | 'school_settings'
  | 'session_config'
  | 'admin_config'
  | 'students'
  | 'students_meta'
  | 'fees'
  | 'academics'
  | 'finance'
  | 'budgets'
  | 'staff'
  | 'payroll'
  | 'notices';

export const MODULE_TO_STORAGE_KEY: Record<CloudModuleKey, string> = {
  school_settings: 'aurora-pathshala-school-settings-v1',
  session_config: 'aurora-pathshala-session-config-v1',
  admin_config: 'aurora-pathshala-admin-config-v1',
  students: 'aurora-pathshala-students-v1',
  students_meta: 'aurora-pathshala-students-meta-v1',
  fees: 'aurora-pathshala-fees-v1',
  academics: 'aurora-pathshala-academics-v1',
  finance: 'aurora-pathshala-finance-v1',
  budgets: 'aurora-pathshala-budgets-v1',
  staff: 'aurora-pathshala-staff-v1',
  payroll: 'aurora-pathshala-payroll-v1',
  notices: 'aurora-pathshala-notices-v1',
};

export const CLOUD_SYNC_EVENT = 'aurora-cloud-module-updated';

interface ActiveCloudSession {
  schoolId: string | null;
  userId: string | null;
  isDemoMode: boolean;
  onSyncStateChange?: (status: 'syncing' | 'synced' | 'offline') => void;
}

interface PendingSnapshotWrite {
  schoolId: string;
  moduleKey: CloudModuleKey;
  payload: unknown;
  userId: string | null;
  timer: ReturnType<typeof setTimeout>;
}

let activeCloudSession: ActiveCloudSession = {
  schoolId: null,
  userId: null,
  isDemoMode: true,
};

// Prevents a newly-opened browser from overwriting live cloud records before initial pull finishes
let cloudHydratedSchoolId: string | null = null;

// Tracks last known serialized payload per module to prevent mount-echo writes & ping-pong loops
const lastSyncedSerialized = new Map<CloudModuleKey, string>();
const pendingWrites = new Map<string, PendingSnapshotWrite>();
let unloadHooksRegistered = false;

function dispatchCloudModuleEvent(moduleKey: CloudModuleKey | 'ALL'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CLOUD_SYNC_EVENT, { detail: { moduleKey } }));
}

/**
 * Subscribe any React view/component to live <300ms cloud updates for one or more modules.
 */
export function onCloudModuleSync(
  targets: CloudModuleKey | CloudModuleKey[],
  callback: () => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const targetList = Array.isArray(targets) ? targets : [targets];
  const handler = (event: Event) => {
    const custom = event as CustomEvent<{ moduleKey?: CloudModuleKey | 'ALL' }>;
    const key = custom.detail?.moduleKey;
    if (key === 'ALL' || (key && targetList.includes(key))) {
      callback();
    }
  };
  window.addEventListener(CLOUD_SYNC_EVENT, handler);
  return () => window.removeEventListener(CLOUD_SYNC_EVENT, handler);
}

/**
 * Updates the active multi-school cloud session context used by all module stores.
 */
export function setActiveCloudSession(next: ActiveCloudSession): void {
  if (activeCloudSession.schoolId !== next.schoolId) {
    cloudHydratedSchoolId = null;
  }
  activeCloudSession = next;

  if (typeof window !== 'undefined' && !unloadHooksRegistered) {
    unloadHooksRegistered = true;
    const handleFlush = () => {
      void flushPendingCloudSnapshots();
    };
    window.addEventListener('pagehide', handleFlush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        void flushPendingCloudSnapshots();
      }
    });
  }
}

async function executeUpsert(
  schoolId: string,
  moduleKey: CloudModuleKey,
  payload: unknown,
  userId: string | null
): Promise<boolean> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !schoolId) return false;
  try {
    const { error } = await supabase.from('school_module_snapshots').upsert(
      {
        school_id: schoolId,
        module_key: moduleKey,
        payload,
        updated_by: userId || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'school_id,module_key' }
    );
    return !error;
  } catch {
    return false;
  }
}

/**
 * Immediately flushes all debounced writes (called on tab hide, school switch, or sign-out).
 */
export async function flushPendingCloudSnapshots(): Promise<void> {
  if (pendingWrites.size === 0) return;
  const entries = Array.from(pendingWrites.entries());
  pendingWrites.clear();
  await Promise.all(
    entries.map(([, item]) => {
      clearTimeout(item.timer);
      return executeUpsert(item.schoolId, item.moduleKey, item.payload, item.userId);
    })
  );
}

/**
 * Wipes cached school module data from localStorage when switching schools or signing out,
 * guaranteeing zero cross-school visual/data leakage.
 */
export function clearSchoolModuleCache(): void {
  cloudHydratedSchoolId = null;
  lastSyncedSerialized.clear();
  if (typeof window === 'undefined') return;
  for (const lsKey of Object.values(MODULE_TO_STORAGE_KEY)) {
    try {
      localStorage.removeItem(lsKey);
    } catch {
      // ignore
    }
  }
}

/**
 * Debounced instant push of any module snapshot into Supabase PostgreSQL.
 * Automatically triggers Supabase Realtime broadcast (<300ms) to all connected
 * devices belonging to the same `schoolId`.
 */
export function pushModuleSnapshot(
  schoolId: string | null | undefined,
  moduleKey: CloudModuleKey,
  payload: unknown,
  userId?: string | null
): void {
  if (!isSupabaseConfigured || !schoolId) return;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  let serialized = '';
  try {
    serialized = JSON.stringify(payload);
  } catch {
    return;
  }

  // Skip echo writes if identical to the last synced cloud payload
  if (lastSyncedSerialized.get(moduleKey) === serialized) return;
  lastSyncedSerialized.set(moduleKey, serialized);

  const timerKey = `${schoolId}::${moduleKey}`;
  const existing = pendingWrites.get(timerKey);
  if (existing) clearTimeout(existing.timer);

  activeCloudSession.onSyncStateChange?.('syncing');

  const timer = setTimeout(async () => {
    pendingWrites.delete(timerKey);
    const ok = await executeUpsert(schoolId, moduleKey, payload, userId || null);
    activeCloudSession.onSyncStateChange?.(ok ? 'synced' : 'offline');
  }, 350);

  pendingWrites.set(timerKey, {
    schoolId,
    moduleKey,
    payload,
    userId: userId || null,
    timer,
  });
}

/**
 * Called directly by every module store (`saveFeesState`, `saveAcademicsBundle`, etc.)
 * so EVERY module automatically persists to Supabase Cloud when signed in.
 */
export function notifyLocalModuleWrite(moduleKey: CloudModuleKey, payload: unknown): void {
  if (!isSupabaseConfigured || activeCloudSession.isDemoMode || !activeCloudSession.schoolId) {
    return;
  }
  // Never overwrite cloud data before initial pull completes for this school
  if (cloudHydratedSchoolId !== activeCloudSession.schoolId) {
    return;
  }
  pushModuleSnapshot(
    activeCloudSession.schoolId,
    moduleKey,
    payload,
    activeCloudSession.userId
  );
}

/**
 * Pulls all cloud snapshots for an active school workspace, hydrates local cache,
 * and notifies every mounted module view to refresh cleanly.
 */
export async function pullAllSchoolSnapshots(
  schoolId: string
): Promise<Partial<Record<CloudModuleKey, unknown>>> {
  const result: Partial<Record<CloudModuleKey, unknown>> = {};
  if (!isSupabaseConfigured || !schoolId) return result;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return result;

  try {
    const { data, error } = await supabase
      .from('school_module_snapshots')
      .select('module_key, payload')
      .eq('school_id', schoolId);

    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const key = row.module_key as CloudModuleKey;
        result[key] = row.payload;
        const lsKey = MODULE_TO_STORAGE_KEY[key];
        if (lsKey && typeof window !== 'undefined') {
          try {
            const serialized = JSON.stringify(row.payload);
            lastSyncedSerialized.set(key, serialized);
            localStorage.setItem(lsKey, serialized);
          } catch {
            // ignore localStorage quota errors
          }
        }
      }
    }
  } catch {
    // ignore network errors
  } finally {
    cloudHydratedSchoolId = schoolId;
    dispatchCloudModuleEvent('ALL');
  }

  return result;
}

/**
 * Subscribes to live PostgreSQL changes for a specific school workspace.
 * Whenever another device (e.g. Accountant laptop or Teacher phone) updates any
 * module, this callback fires in <300ms over WebSocket and refreshes live views.
 */
let cloudSyncChannelSeq = 0;

export function subscribeToSchoolRealtime(
  schoolId: string,
  currentUserId: string | null,
  onRemoteSnapshot: (moduleKey: CloudModuleKey, payload: unknown) => void,
  onStatusChange?: (status: 'connecting' | 'synced' | 'offline') => void
): () => void {
  if (!isSupabaseConfigured || !schoolId) {
    return () => {};
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return () => {};

  onStatusChange?.('connecting');

  cloudSyncChannelSeq += 1;
  const channel: RealtimeChannel = supabase
    .channel(`school-sync:${schoolId}:${cloudSyncChannelSeq}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'school_module_snapshots',
        filter: `school_id=eq.${schoolId}`,
      },
      (change) => {
        const nextRow = change.new as
          | { module_key?: CloudModuleKey; payload?: unknown; updated_by?: string | null }
          | undefined;
        if (!nextRow?.module_key || nextRow.payload === undefined) return;

        let serialized = '';
        try {
          serialized = JSON.stringify(nextRow.payload);
        } catch {
          return;
        }

        // Skip echo if payload is already identical to what this tab last synced
        if (lastSyncedSerialized.get(nextRow.module_key) === serialized) return;
        lastSyncedSerialized.set(nextRow.module_key, serialized);

        const lsKey = MODULE_TO_STORAGE_KEY[nextRow.module_key];
        if (lsKey && typeof window !== 'undefined') {
          try {
            localStorage.setItem(lsKey, serialized);
          } catch {
            // ignore
          }
        }
        dispatchCloudModuleEvent(nextRow.module_key);
        onRemoteSnapshot(nextRow.module_key, nextRow.payload);
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        onStatusChange?.('synced');
      } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onStatusChange?.('offline');
      }
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}
