import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type VerifyType = 'receipt' | 'student';

interface SnapshotTransaction {
  id?: string;
  studentId?: string;
  receiptNo?: string;
  date?: string;
  feeType?: string;
  month?: string;
  amount?: number;
  paid?: number;
  mode?: string;
  referenceNo?: string;
  status?: string;
  collectedBy?: string;
}

interface SnapshotReversal {
  receiptNo?: string;
  studentName?: string;
  amount?: number;
  reason?: string;
  authorizedBy?: string;
  reversedAt?: string;
}

interface SnapshotStudent {
  id?: string;
  admissionNo?: string;
  name?: string;
  class?: string;
  section?: string;
  roll?: string;
  shift?: string;
  medium?: string;
  bloodGroup?: string;
  academicSession?: string;
  status?: string;
  photoUrl?: string;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawType = (searchParams.get('type') || 'receipt').trim().toLowerCase();
    const type: VerifyType = rawType === 'student' ? 'student' : 'receipt';
    const code = (searchParams.get('code') || '').trim().toUpperCase();
    const ref = (searchParams.get('ref') || '').trim();

    if (!code || !ref) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Both School Code and Reference Number (Receipt No. or Student ID) are required.',
        },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Cloud verification service is not configured on this server.',
        },
        { status: 503 }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 1. Lookup school by school_code
    const { data: schoolRow, error: schoolErr } = await adminClient
      .from('schools')
      .select('id, school_code, name, eiin, board, school_logo_url, current_session')
      .ilike('school_code', code)
      .maybeSingle();

    if (schoolErr || !schoolRow) {
      return NextResponse.json({
        ok: true,
        type,
        status: 'not_found',
        verifiedAt: new Date().toISOString(),
        message: `No registered campus matched School Code "${code}".`,
      });
    }

    const schoolInfo = {
      name: schoolRow.name || 'Aurora Pathshala Campus',
      schoolCode: schoolRow.school_code || code,
      eiin: schoolRow.eiin || '134521',
      board: schoolRow.board || 'Dhaka Board',
      logoUrl: schoolRow.school_logo_url || '',
      currentSession: schoolRow.current_session || '2026-27',
    };

    // Helper: load students snapshot fallback when needed
    const loadSnapshotStudents = async (): Promise<SnapshotStudent[]> => {
      const { data: snap } = await adminClient
        .from('school_module_snapshots')
        .select('payload')
        .eq('school_id', schoolRow.id)
        .eq('module_key', 'students')
        .maybeSingle();
      if (!snap?.payload) return [];
      const payload = snap.payload as unknown;
      if (Array.isArray(payload)) return payload as SnapshotStudent[];
      if (typeof payload === 'object' && payload !== null && Array.isArray((payload as { students?: unknown[] }).students)) {
        return (payload as { students: SnapshotStudent[] }).students;
      }
      return [];
    };

    // =========================================================================
    // 2A. FEE RECEIPT VERIFICATION (Row-Level + Snapshot Fallback + Reversal Check)
    // =========================================================================
    if (type === 'receipt') {
      const refLower = ref.toLowerCase();

      // Check immutable reversal log first
      const { data: revRow } = await adminClient
        .from('fee_reversals')
        .select('receipt_no, student_name, amount, reason, authorized_by, reversed_at')
        .eq('school_id', schoolRow.id)
        .ilike('receipt_no', ref)
        .maybeSingle();

      // Check row-level fee_transactions
      const { data: txRow } = await adminClient
        .from('fee_transactions')
        .select('id, student_id, receipt_no, fee_type, billing_month, amount, paid, payment_mode, reference_no, status, collected_by, tx_date, payload')
        .eq('school_id', schoolRow.id)
        .ilike('receipt_no', ref)
        .maybeSingle();

      let matchedTx: SnapshotTransaction | null = null;
      let matchedReversal: SnapshotReversal | null = revRow
        ? {
            receiptNo: revRow.receipt_no,
            studentName: revRow.student_name,
            amount: Number(revRow.amount || 0),
            reason: revRow.reason,
            authorizedBy: revRow.authorized_by,
            reversedAt: revRow.reversed_at,
          }
        : null;

      if (txRow) {
        const txPayload = (txRow.payload || {}) as SnapshotTransaction;
        matchedTx = {
          id: txRow.id,
          studentId: txRow.student_id || txPayload.studentId,
          receiptNo: txRow.receipt_no,
          date: txRow.tx_date || txPayload.date || '',
          feeType: txRow.fee_type || txPayload.feeType || 'Tuition Fee',
          month: txRow.billing_month || txPayload.month || '',
          amount: Number(txRow.amount ?? txPayload.amount ?? 0),
          paid: Number(txRow.paid ?? txPayload.paid ?? 0),
          mode: txRow.payment_mode || txPayload.mode || 'Cash',
          referenceNo: txRow.reference_no || txPayload.referenceNo || '',
          status: txRow.status || txPayload.status || 'Paid',
          collectedBy: txRow.collected_by || txPayload.collectedBy || 'Accounts Desk',
        };
      }

      // Fallback to fees module snapshot if missing in row-level tables
      if (!matchedTx || !matchedReversal) {
        const { data: feesSnap } = await adminClient
          .from('school_module_snapshots')
          .select('payload')
          .eq('school_id', schoolRow.id)
          .eq('module_key', 'fees')
          .maybeSingle();

        const snapPayload = (feesSnap?.payload || {}) as {
          transactions?: SnapshotTransaction[];
          reversals?: SnapshotReversal[];
        };

        if (!matchedReversal && Array.isArray(snapPayload.reversals)) {
          const foundRev = snapPayload.reversals.find(
            (r) => (r.receiptNo || '').trim().toLowerCase() === refLower
          );
          if (foundRev) matchedReversal = foundRev;
        }

        if (!matchedTx && Array.isArray(snapPayload.transactions)) {
          const foundTx = snapPayload.transactions.find(
            (t) => (t.receiptNo || '').trim().toLowerCase() === refLower
          );
          if (foundTx) matchedTx = foundTx;
        }
      }

      // If reversed/voided, immediately return fraud-proof REVERSED status!
      if (matchedReversal) {
        return NextResponse.json({
          ok: true,
          type: 'receipt',
          status: 'reversed',
          verifiedAt: new Date().toISOString(),
          school: schoolInfo,
          reversal: {
            receiptNo: matchedReversal.receiptNo || ref,
            studentName: matchedReversal.studentName || 'Student Record',
            amount: Number(matchedReversal.amount || matchedTx?.paid || 0),
            reason: matchedReversal.reason || 'Reversed by authorized accounts desk',
            authorizedBy: matchedReversal.authorizedBy || 'School Administration',
            reversedAt: matchedReversal.reversedAt || '',
          },
          message: 'This receipt has been officially REVERSED / VOIDED on the school ledger.',
        });
      }

      if (!matchedTx) {
        return NextResponse.json({
          ok: true,
          type: 'receipt',
          status: 'not_found',
          verifiedAt: new Date().toISOString(),
          school: schoolInfo,
          message: `Receipt "${ref}" was not found in ${schoolInfo.name}'s verified ledger.`,
        });
      }

      // Enrich minimal student identity (name, class, section, roll, admissionNo) — NO private PII
      let studentName = 'Registered Student';
      let admissionNo = '';
      let studentClass = '';
      let section = '';
      let roll = '';

      if (matchedTx.studentId) {
        const { data: stRow } = await adminClient
          .from('students')
          .select('name, admission_no, class_name, section, roll')
          .eq('school_id', schoolRow.id)
          .eq('id', matchedTx.studentId)
          .maybeSingle();

        if (stRow) {
          studentName = stRow.name || studentName;
          admissionNo = stRow.admission_no || '';
          studentClass = stRow.class_name || '';
          section = stRow.section || '';
          roll = stRow.roll || '';
        } else {
          const snapStudents = await loadSnapshotStudents();
          const stSnap = snapStudents.find((s) => s.id === matchedTx?.studentId);
          if (stSnap) {
            studentName = stSnap.name || studentName;
            admissionNo = stSnap.admissionNo || '';
            studentClass = stSnap.class || '';
            section = stSnap.section || '';
            roll = stSnap.roll || '';
          }
        }
      }

      return NextResponse.json({
        ok: true,
        type: 'receipt',
        status: 'verified',
        verifiedAt: new Date().toISOString(),
        school: schoolInfo,
        receipt: {
          receiptNo: matchedTx.receiptNo || ref,
          date: matchedTx.date || '',
          feeType: matchedTx.feeType || 'Tuition Fee',
          month: matchedTx.month || '',
          amount: Number(matchedTx.amount || matchedTx.paid || 0),
          paid: Number(matchedTx.paid || 0),
          mode: matchedTx.mode || 'Cash',
          referenceNo: matchedTx.referenceNo || 'COUNTER-VERIFIED',
          paymentStatus: matchedTx.status || 'Paid',
          collectedBy: matchedTx.collectedBy || 'Accounts Desk',
          studentName,
          admissionNo,
          studentClass,
          section,
          roll,
        },
        message: 'Official fee receipt verified directly against the immutable cloud ledger.',
      });
    }

    // =========================================================================
    // 2B. STUDENT SMART ID CARD VERIFICATION (Minimal Safe Public Fields Only)
    // =========================================================================
    const { data: studentRow } = await adminClient
      .from('students')
      .select('admission_no, name, class_name, section, roll, shift, medium, blood_group, academic_session, status, payload')
      .eq('school_id', schoolRow.id)
      .ilike('admission_no', ref)
      .maybeSingle();

    let verifiedStudent: {
      name: string;
      admissionNo: string;
      studentClass: string;
      section: string;
      roll: string;
      shift: string;
      medium: string;
      bloodGroup: string;
      academicSession: string;
      status: string;
      photoUrl: string;
    } | null = null;

    if (studentRow) {
      const payload = (studentRow.payload || {}) as SnapshotStudent;
      verifiedStudent = {
        name: studentRow.name || payload.name || 'Student',
        admissionNo: studentRow.admission_no || ref.toUpperCase(),
        studentClass: studentRow.class_name || payload.class || '',
        section: studentRow.section || payload.section || 'A',
        roll: studentRow.roll || payload.roll || '',
        shift: studentRow.shift || payload.shift || 'Morning',
        medium: studentRow.medium || payload.medium || 'Bangla Medium',
        bloodGroup: studentRow.blood_group || payload.bloodGroup || 'O+',
        academicSession: studentRow.academic_session || payload.academicSession || schoolInfo.currentSession,
        status: studentRow.status || payload.status || 'Active',
        photoUrl: payload.photoUrl || '',
      };
    } else {
      const snapStudents = await loadSnapshotStudents();
      const refLower = ref.toLowerCase();
      const stSnap = snapStudents.find(
        (s) => (s.admissionNo || '').trim().toLowerCase() === refLower
      );
      if (stSnap) {
        verifiedStudent = {
          name: stSnap.name || 'Student',
          admissionNo: stSnap.admissionNo || ref.toUpperCase(),
          studentClass: stSnap.class || '',
          section: stSnap.section || 'A',
          roll: stSnap.roll || '',
          shift: stSnap.shift || 'Morning',
          medium: stSnap.medium || 'Bangla Medium',
          bloodGroup: stSnap.bloodGroup || 'O+',
          academicSession: stSnap.academicSession || schoolInfo.currentSession,
          status: stSnap.status || 'Active',
          photoUrl: stSnap.photoUrl || '',
        };
      }
    }

    if (!verifiedStudent) {
      return NextResponse.json({
        ok: true,
        type: 'student',
        status: 'not_found',
        verifiedAt: new Date().toISOString(),
        school: schoolInfo,
        message: `Student ID "${ref}" was not found in ${schoolInfo.name}'s active directory.`,
      });
    }

    const isActive = verifiedStudent.status.toLowerCase() === 'active';

    return NextResponse.json({
      ok: true,
      type: 'student',
      status: isActive ? 'verified' : 'inactive',
      verifiedAt: new Date().toISOString(),
      school: schoolInfo,
      student: verifiedStudent,
      message: isActive
        ? 'Active Student Smart ID verified on the official campus directory.'
        : `Student record found with status: ${verifiedStudent.status}.`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Verification failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
