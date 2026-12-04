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
  staff: 'aurora-pathshala-staff-v1',
  payroll: 'aurora-pathshala-payroll-v1',
  notices: 'aurora-pathshala-notices-v1',
};

const pushTimers = new Map<string, ReturnType<typeof setTimeout>>();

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

  const timerKey = `${schoolId}::${moduleKey}`;
  const existing = pushTimers.get(timerKey);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(async () => {
    pushTimers.delete(timerKey);
    try {
      await supabase.from('school_module_snapshots').upsert(
        {
          school_id: schoolId,
          module_key: moduleKey,
          payload,
          updated_by: userId || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'school_id,module_key' }
      );
    } catch {
      // Keep UI responsive even if temporarily offline
    }
  }, 350);

  pushTimers.set(timerKey, timer);
}

/**
 * Pulls all cloud snapshots for an active school workspace and hydrates local cache.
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

    if (error || !Array.isArray(data)) return result;

    for (const row of data) {
      const key = row.module_key as CloudModuleKey;
      result[key] = row.payload;
      const lsKey = MODULE_TO_STORAGE_KEY[key];
      if (lsKey && typeof window !== 'undefined') {
        try {
          localStorage.setItem(lsKey, JSON.stringify(row.payload));
        } catch {
          // ignore localStorage quota errors
        }
      }
    }
  } catch {
    // ignore network errors
  }

  return result;
}

/**
 * Subscribes to live PostgreSQL changes for a specific school workspace.
 * Whenever another device (e.g. Accountant laptop or Teacher phone) updates any
 * module, this callback fires in <300ms over WebSocket.
 */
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

  const channel: RealtimeChannel = supabase
    .channel(`school-sync:${schoolId}`)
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
        // Skip echoing our own immediate writes when possible
        if (currentUserId && nextRow.updated_by === currentUserId) return;

        const lsKey = MODULE_TO_STORAGE_KEY[nextRow.module_key];
        if (lsKey && typeof window !== 'undefined') {
          try {
            localStorage.setItem(lsKey, JSON.stringify(nextRow.payload));
          } catch {
            // ignore
          }
        }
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
