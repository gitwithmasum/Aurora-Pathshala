'use client';

import { RealtimeChannel } from '@supabase/supabase-js';
import { FeeTransaction, NoticeItem, Student } from '@/types';
import { FeeReversalRecord } from '@/components/fees/fees-store';
import { AttendanceLedger, AttendanceStatus } from '@/components/academics/academics-store';
import { getSupabaseBrowserClient, isSupabaseConfigured } from './client';

/**
 * Produces a school-scoped primary key (`${schoolId}::${localId}`) so two
 * schools using identical client IDs (e.g. `std-1`, `not-1`) never collide.
 */
export function makeScopedRowId(schoolId: string, localId: string): string {
  const prefix = `${schoolId}::`;
  return localId.startsWith(prefix) ? localId : `${prefix}${localId}`;
}

export function stripScopedRowId(schoolId: string, scopedId: string): string {
  const prefix = `${schoolId}::`;
  return scopedId.startsWith(prefix) ? scopedId.slice(prefix.length) : scopedId;
}

function toSafeIsoDate(raw?: string): string {
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return raw.trim();
  }
  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return new Date().toISOString().slice(0, 10);
}

// ============================================================================
// 1. ROW-LEVEL STUDENTS REPOSITORY (`public.students`)
// ============================================================================
function mapStudentToDbRow(schoolId: string, student: Student) {
  return {
    id: makeScopedRowId(schoolId, student.id),
    school_id: schoolId,
    admission_no: student.admissionNo || `ADM-${student.id.slice(-4)}`,
    name: student.name || 'Student',
    class_name: student.class || '10',
    section: student.section || 'A',
    roll: student.roll || '001',
    medium: student.medium || 'Bangla Medium',
    shift: student.shift || 'Morning',
    gender: student.gender || 'Male',
    blood_group: student.bloodGroup || null,
    contact: student.contact || null,
    status: student.status || 'Active',
    academic_session: student.academicSession || '2026-27',
    total_fee: Number(student.fees?.totalFee || 0),
    paid_amount: Number(student.fees?.paidAmount || 0),
    balance: Number(student.fees?.balance || 0),
    payload: student,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchSchoolStudentsRows(schoolId: string): Promise<Student[] | null> {
  if (!isSupabaseConfigured || !schoolId) return null;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('students')
      .select('payload')
      .eq('school_id', schoolId)
      .order('updated_at', { ascending: false });

    if (error || !Array.isArray(data)) return null;
    return data
      .map((row) => row.payload as Student)
      .filter((s): s is Student => Boolean(s && typeof s === 'object' && s.id));
  } catch {
    return null;
  }
}

export async function upsertStudentRow(schoolId: string, student: Student): Promise<boolean> {
  if (!isSupabaseConfigured || !schoolId) return false;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  try {
    const { error } = await supabase
      .from('students')
      .upsert(mapStudentToDbRow(schoolId, student), { onConflict: 'id' });
    return !error;
  } catch {
    return false;
  }
}

export async function upsertStudentsBatchRows(
  schoolId: string,
  studentsList: Student[]
): Promise<boolean> {
  if (!isSupabaseConfigured || !schoolId || studentsList.length === 0) return false;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  try {
    const rows = studentsList.map((s) => mapStudentToDbRow(schoolId, s));
    const { error } = await supabase.from('students').upsert(rows, { onConflict: 'id' });
    return !error;
  } catch {
    return false;
  }
}

// ============================================================================
// 2. IMMUTABLE FINANCIAL LEDGER (`public.fee_transactions` & `public.fee_reversals`)
// ============================================================================
export async function insertFeeTransactionRow(
  schoolId: string,
  studentId: string,
  tx: FeeTransaction
): Promise<boolean> {
  if (!isSupabaseConfigured || !schoolId) return false;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  try {
    const { error } = await supabase.from('fee_transactions').insert({
      id: makeScopedRowId(schoolId, tx.id),
      school_id: schoolId,
      student_id: makeScopedRowId(schoolId, studentId),
      receipt_no: tx.receiptNo || tx.id,
      fee_type: tx.feeType || 'Tuition Fee',
      billing_month: tx.month || null,
      amount: Number(tx.amount || 0),
      paid: Number(tx.paid || 0),
      payment_mode: tx.mode || 'Cash',
      reference_no: tx.referenceNo || null,
      status: tx.status || 'Paid',
      collected_by: tx.collectedBy || null,
      tx_date: toSafeIsoDate(tx.date),
      payload: tx,
    });
    // Ignore unique PK violation (23505) since fee receipts are immutable append-only
    return !error || error.code === '23505';
  } catch {
    return false;
  }
}

export async function insertFeeReversalRow(
  schoolId: string,
  rev: FeeReversalRecord
): Promise<boolean> {
  if (!isSupabaseConfigured || !schoolId) return false;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  try {
    const { error } = await supabase.from('fee_reversals').insert({
      id: makeScopedRowId(schoolId, rev.id),
      school_id: schoolId,
      receipt_no: rev.receiptNo,
      student_name: rev.studentName,
      amount: Number(rev.amount || 0),
      reason: rev.reason,
      authorized_by: rev.authorizedBy,
      payload: rev,
    });
    return !error || error.code === '23505';
  } catch {
    return false;
  }
}

// ============================================================================
// 3. ROW-LEVEL NOTICES REPOSITORY (`public.notices`)
// ============================================================================
function mapNoticeToDbRow(schoolId: string, notice: NoticeItem) {
  return {
    id: makeScopedRowId(schoolId, notice.id),
    school_id: schoolId,
    title: notice.title,
    content: notice.content,
    category: notice.category || 'General',
    target_role: notice.targetRole || 'All',
    is_pinned: Boolean(notice.isPinned),
    is_archived: Boolean(notice.isArchived),
    notice_date: toSafeIsoDate(notice.date),
    payload: notice,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchSchoolNoticesRows(schoolId: string): Promise<NoticeItem[] | null> {
  if (!isSupabaseConfigured || !schoolId) return null;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('notices')
      .select('payload')
      .eq('school_id', schoolId)
      .order('updated_at', { ascending: false });

    if (error || !Array.isArray(data)) return null;
    return data
      .map((row) => row.payload as NoticeItem)
      .filter((n): n is NoticeItem => Boolean(n && typeof n === 'object' && n.id));
  } catch {
    return null;
  }
}

export async function upsertNoticeRow(schoolId: string, notice: NoticeItem): Promise<boolean> {
  if (!isSupabaseConfigured || !schoolId) return false;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  try {
    const { error } = await supabase
      .from('notices')
      .upsert(mapNoticeToDbRow(schoolId, notice), { onConflict: 'id' });
    return !error;
  } catch {
    return false;
  }
}

export async function upsertNoticesBatchRows(
  schoolId: string,
  list: NoticeItem[]
): Promise<boolean> {
  if (!isSupabaseConfigured || !schoolId || list.length === 0) return false;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  try {
    const rows = list.map((n) => mapNoticeToDbRow(schoolId, n));
    const { error } = await supabase.from('notices').upsert(rows, { onConflict: 'id' });
    return !error;
  } catch {
    return false;
  }
}

export async function deleteNoticeRow(schoolId: string, noticeId: string): Promise<boolean> {
  if (!isSupabaseConfigured || !schoolId) return false;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  try {
    const { error } = await supabase
      .from('notices')
      .delete()
      .eq('school_id', schoolId)
      .eq('id', makeScopedRowId(schoolId, noticeId));
    return !error;
  } catch {
    return false;
  }
}

// ============================================================================
// 4. ROW-LEVEL ATTENDANCE REPOSITORY (`public.attendance_records`)
//    Gracefully degrades if Phase 2 SQL migration hasn't been run yet.
// ============================================================================
export async function fetchSchoolAttendanceRows(
  schoolId: string
): Promise<AttendanceLedger | null> {
  if (!isSupabaseConfigured || !schoolId) return null;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('attendance_records')
      .select('attendance_date, scope, entity_id, status')
      .eq('school_id', schoolId);

    if (error || !Array.isArray(data)) return null;
    const ledger: AttendanceLedger = {};
    for (const row of data) {
      const key = `${row.attendance_date}::${row.scope}::${row.entity_id}`;
      ledger[key] = row.status as AttendanceStatus;
    }
    return ledger;
  } catch {
    return null;
  }
}

export async function upsertAttendanceEntries(
  schoolId: string,
  entries: { key: string; status: AttendanceStatus }[],
  userId?: string | null
): Promise<boolean> {
  if (!isSupabaseConfigured || !schoolId || entries.length === 0) return false;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  const rows = entries
    .map(({ key, status }) => {
      const parts = key.split('::');
      if (parts.length !== 3) return null;
      const [attendance_date, scope, entity_id] = parts;
      if (scope !== 'student' && scope !== 'staff') return null;
      return {
        school_id: schoolId,
        attendance_date: toSafeIsoDate(attendance_date),
        scope,
        entity_id,
        status,
        updated_by: userId || null,
        updated_at: new Date().toISOString(),
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (rows.length === 0) return false;

  try {
    const { error } = await supabase
      .from('attendance_records')
      .upsert(rows, { onConflict: 'school_id,attendance_date,scope,entity_id' });
    return !error;
  } catch {
    return false;
  }
}

// ============================================================================
// 5. MULTIPLEXED ROW-LEVEL REALTIME SUBSCRIBER (<300ms PER-ROW MERGE)
// ============================================================================
export interface RowRealtimeHandlers {
  onStudentUpsert?: (student: Student) => void;
  onStudentDelete?: (studentId: string) => void;
  onNoticeUpsert?: (notice: NoticeItem) => void;
  onNoticeDelete?: (noticeId: string) => void;
  onAttendanceUpsert?: (key: string, status: AttendanceStatus) => void;
}

let rowRealtimeChannelSeq = 0;

export function subscribeToRowLevelRealtime(
  schoolId: string,
  handlers: RowRealtimeHandlers
): () => void {
  if (!isSupabaseConfigured || !schoolId) return () => {};
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return () => {};

  const wantsStudents = Boolean(handlers.onStudentUpsert || handlers.onStudentDelete);
  const wantsNotices = Boolean(handlers.onNoticeUpsert || handlers.onNoticeDelete);
  const wantsAttendance = Boolean(handlers.onAttendanceUpsert);
  if (!wantsStudents && !wantsNotices && !wantsAttendance) return () => {};

  try {
    rowRealtimeChannelSeq += 1;
    let channel: RealtimeChannel = supabase.channel(
      `row-sync:${schoolId}:${rowRealtimeChannelSeq}`
    );

    if (wantsStudents) {
      channel = channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'students',
          filter: `school_id=eq.${schoolId}`,
        },
        (change) => {
          if (change.eventType === 'DELETE') {
            const oldRec = change.old as { id?: string } | undefined;
            if (oldRec?.id) {
              handlers.onStudentDelete?.(stripScopedRowId(schoolId, oldRec.id));
            }
            return;
          }
          const nextRec = change.new as { payload?: Student } | undefined;
          if (nextRec?.payload?.id) {
            handlers.onStudentUpsert?.(nextRec.payload);
          }
        }
      );
    }

    if (wantsNotices) {
      channel = channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notices',
          filter: `school_id=eq.${schoolId}`,
        },
        (change) => {
          if (change.eventType === 'DELETE') {
            const oldRec = change.old as { id?: string } | undefined;
            if (oldRec?.id) {
              handlers.onNoticeDelete?.(stripScopedRowId(schoolId, oldRec.id));
            }
            return;
          }
          const nextRec = change.new as { payload?: NoticeItem } | undefined;
          if (nextRec?.payload?.id) {
            handlers.onNoticeUpsert?.(nextRec.payload);
          }
        }
      );
    }

    if (wantsAttendance) {
      channel = channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance_records',
          filter: `school_id=eq.${schoolId}`,
        },
        (change) => {
          const nextRec = change.new as
            | {
                attendance_date?: string;
                scope?: string;
                entity_id?: string;
                status?: AttendanceStatus;
              }
            | undefined;
          if (
            nextRec?.attendance_date &&
            nextRec?.scope &&
            nextRec?.entity_id &&
            nextRec?.status
          ) {
            handlers.onAttendanceUpsert?.(
              `${nextRec.attendance_date}::${nextRec.scope}::${nextRec.entity_id}`,
              nextRec.status
            );
          }
        }
      );
    }

    channel.subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}
