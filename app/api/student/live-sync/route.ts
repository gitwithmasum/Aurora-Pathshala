import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { NoticeItem, SchoolSettings, Student } from '@/types';
import { AcademicsBundle, AttendanceLedger, AttendanceStatus } from '@/components/academics/academics-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as const;

function normalizeAdm(val?: string | null): string {
  return (val || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function isStudentVisibleNotice(n: NoticeItem): boolean {
  if (!n || n.isArchived) return false;
  const role = (n.targetRole || 'All').trim().toLowerCase();
  if (
    role.includes('staff') ||
    role.includes('teacher') ||
    role.includes('admin') ||
    role.includes('accountant') ||
    role.includes('faculty')
  ) {
    return false;
  }
  return (
    role === 'all' ||
    role.includes('student') ||
    role.includes('parent') ||
    role.includes('guardian') ||
    role.includes('scholar')
  );
}

/**
 * STRICT PRIVACY-ISOLATED REALTIME SYNC ENDPOINT FOR STUDENT & PARENT PORTAL
 *
 * - Authenticates caller via Supabase JWT (`Authorization: Bearer <token>`).
 * - Resolves caller's active `student` / `parent` membership & `linked_admission_no`.
 * - Merges BOTH normalized row-level tables AND `school_module_snapshots` so Admin updates
 *   from ANY module (Student Profile, Fees/Receipts, Daily Attendance, Exams/Routine, Marks,
 *   Notices, School Settings) are ALWAYS returned fresh immediately.
 * - Strictly strips ALL other students' records, ALL staff/finance/audit data, and ALL
 *   Staff/Teacher-only notices ON THE SERVER before sending a single byte to the browser.
 */
export async function GET(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { ok: false, error: 'Cloud service not configured on server.' },
        { status: 503 }
      );
    }

    const authHeader = req.headers.get('authorization') || '';
    const accessToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!accessToken) {
      return NextResponse.json({ ok: false, error: 'Missing auth token.' }, { status: 401 });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userData, error: userErr } = await admin.auth.getUser(accessToken);
    if (userErr || !userData?.user) {
      return NextResponse.json({ ok: false, error: 'Invalid or expired session.' }, { status: 401 });
    }

    const caller = userData.user;
    const { data: memberships, error: memErr } = await admin
      .from('school_memberships')
      .select('school_id, role, status, linked_admission_no, schools(id, school_code, name)')
      .eq('user_id', caller.id)
      .eq('status', 'active');

    if (memErr || !Array.isArray(memberships) || memberships.length === 0) {
      return NextResponse.json({ ok: false, error: 'No active school membership.' }, { status: 403 });
    }

    const scholarMembership = memberships.find(
      (m) => m.role === 'student' || m.role === 'parent'
    );
    if (!scholarMembership) {
      return NextResponse.json(
        { ok: false, error: 'Endpoint restricted to Student / Parent accounts.' },
        { status: 403 }
      );
    }

    const schoolId = String(scholarMembership.school_id);
    const linkedAdm =
      (scholarMembership.linked_admission_no as string | null) ||
      (typeof caller.user_metadata?.admission_no === 'string'
        ? caller.user_metadata.admission_no
        : null);
    const normTargetAdm = normalizeAdm(linkedAdm);
    const personalEmail = (
      (typeof caller.user_metadata?.personal_email === 'string'
        ? caller.user_metadata.personal_email
        : '') ||
      (caller.email && !caller.email.endsWith('@student.aurorapathshala.local')
        ? caller.email
        : '')
    )
      .trim()
      .toLowerCase();

    // Fetch row-level tables + relevant school snapshots in parallel (<150ms)
    const [studentsRowsRes, noticesRowsRes, attendanceRowsRes, snapshotsRes] = await Promise.all([
      admin
        .from('students')
        .select('payload, updated_at')
        .eq('school_id', schoolId)
        .order('updated_at', { ascending: false }),
      admin
        .from('notices')
        .select('payload, updated_at')
        .eq('school_id', schoolId)
        .order('updated_at', { ascending: false }),
      admin
        .from('attendance_records')
        .select('attendance_date, scope, entity_id, status')
        .eq('school_id', schoolId)
        .eq('scope', 'student'),
      admin
        .from('school_module_snapshots')
        .select('module_key, payload, updated_at')
        .eq('school_id', schoolId)
        .in('module_key', [
          'students',
          'notices',
          'academics',
          'school_settings',
          'session_config',
          'admin_config',
        ]),
    ]);

    const snapshotMap = new Map<string, unknown>();
    if (!snapshotsRes.error && Array.isArray(snapshotsRes.data)) {
      for (const row of snapshotsRes.data) {
        snapshotMap.set(String(row.module_key), row.payload);
      }
    }

    // 1. Merge row-level students & snapshot students cleanly (row-level wins on conflict as newest atomic source)
    const mergedStudentsById = new Map<string, Student>();
    const snapStudents = snapshotMap.get('students');
    if (Array.isArray(snapStudents)) {
      for (const item of snapStudents) {
        const s = item as Student;
        if (s && typeof s === 'object' && s.id) {
          mergedStudentsById.set(s.id, s);
        }
      }
    }
    if (!studentsRowsRes.error && Array.isArray(studentsRowsRes.data)) {
      for (const row of studentsRowsRes.data) {
        const s = row.payload as Student;
        if (s && typeof s === 'object' && s.id) {
          mergedStudentsById.set(s.id, s);
        }
      }
    }
    const allStudents = Array.from(mergedStudentsById.values());

    // Strictly resolve ONLY THIS student's record
    let ownStudent: Student | null = null;
    if (normTargetAdm) {
      ownStudent =
        allStudents.find(
          (s) => (s.admissionNo || '').trim().toUpperCase() === (linkedAdm || '').trim().toUpperCase()
        ) ||
        allStudents.find((s) => normalizeAdm(s.admissionNo) === normTargetAdm) ||
        null;
    }
    if (!ownStudent && personalEmail) {
      ownStudent =
        allStudents.find((s) => (s.email || '').trim().toLowerCase() === personalEmail) || null;
    }

    // Compute ONLY anonymous blood group counts across campus (ZERO student names/phones exposed)
    const anonymousBloodCounts: Record<string, number> = {};
    BLOOD_GROUPS.forEach((g) => {
      anonymousBloodCounts[g] = 0;
    });
    allStudents.forEach((s) => {
      const bg = (s.bloodGroup || '').trim().toUpperCase().replace(/\s+/g, '');
      if (bg in anonymousBloodCounts) {
        anonymousBloodCounts[bg] += 1;
      }
    });

    // 2. Merge & strictly filter Notices to Student/Parent/All ONLY
    const mergedNoticesById = new Map<string, NoticeItem>();
    const snapNotices = snapshotMap.get('notices');
    if (Array.isArray(snapNotices)) {
      for (const item of snapNotices) {
        const n = item as NoticeItem;
        if (n && typeof n === 'object' && n.id) mergedNoticesById.set(n.id, n);
      }
    }
    if (!noticesRowsRes.error && Array.isArray(noticesRowsRes.data)) {
      for (const row of noticesRowsRes.data) {
        const n = row.payload as NoticeItem;
        if (n && typeof n === 'object' && n.id) mergedNoticesById.set(n.id, n);
      }
    }
    const safeNotices = Array.from(mergedNoticesById.values()).filter(isStudentVisibleNotice);

    // 3. Build STRICT self-only Academics bundle (zero other students' attendance or marks!)
    const rawAcademics = snapshotMap.get('academics') as Partial<AcademicsBundle> | undefined;
    const ownAttendance: AttendanceLedger = {};
    const ownMarks: Record<string, Record<string, number>> = {};

    if (ownStudent) {
      const attSuffix = `::student::${ownStudent.id}`;
      // Snapshot attendance filtered strictly to ownStudent.id
      if (rawAcademics?.attendance && typeof rawAcademics.attendance === 'object') {
        Object.entries(rawAcademics.attendance).forEach(([k, v]) => {
          if (k.endsWith(attSuffix)) {
            ownAttendance[k] = v as AttendanceStatus;
          }
        });
      }
      // Row-level attendance_records filtered strictly to ownStudent.id (overrides snapshot as freshest)
      if (!attendanceRowsRes.error && Array.isArray(attendanceRowsRes.data)) {
        for (const row of attendanceRowsRes.data) {
          if (String(row.entity_id) === ownStudent.id) {
            const key = `${row.attendance_date}::student::${row.entity_id}`;
            ownAttendance[key] = row.status as AttendanceStatus;
          }
        }
      }

      // Marks filtered strictly to `::${ownStudent.id}`
      if (rawAcademics?.marks && typeof rawAcademics.marks === 'object') {
        const markSuffix = `::${ownStudent.id}`;
        Object.entries(rawAcademics.marks).forEach(([k, scoreMap]) => {
          if (k.endsWith(markSuffix) && scoreMap && typeof scoreMap === 'object') {
            ownMarks[k] = scoreMap as Record<string, number>;
          }
        });
      }
    }

    const normOwnClass = (ownStudent?.class || '').trim().toLowerCase();
    const safeWeeklyRoutines = Array.isArray(rawAcademics?.weeklyRoutines)
      ? rawAcademics!.weeklyRoutines
          .filter((slot) => {
            if (!slot || typeof slot !== 'object' || !normOwnClass) return false;
            const sc = String(slot.className || '').trim().toLowerCase();
            return (
              sc === normOwnClass ||
              sc === `class ${normOwnClass}` ||
              sc.startsWith(`class ${normOwnClass} `) ||
              sc.startsWith(`class ${normOwnClass}(`) ||
              sc.startsWith(`${normOwnClass} `) ||
              sc.startsWith(`${normOwnClass}(`)
            );
          })
          .map((slot) => ({
            id: slot.id,
            day: slot.day,
            periodLabel: slot.periodLabel,
            startTime: slot.startTime,
            endTime: slot.endTime,
            className: slot.className,
            subject: slot.subject,
            teacherName: slot.teacherName,
            room: slot.room,
            source: slot.source,
          }))
      : [];

    const safeClassHomework = Array.isArray(rawAcademics?.classHomework)
      ? rawAcademics!.classHomework
          .filter((hw) => {
            if (!hw || typeof hw !== 'object' || !normOwnClass) return false;
            const sc = String(hw.className || '').trim().toLowerCase();
            return (
              sc === normOwnClass ||
              sc === `class ${normOwnClass}` ||
              sc.startsWith(`class ${normOwnClass} `) ||
              sc.startsWith(`class ${normOwnClass}(`) ||
              sc.startsWith(`${normOwnClass} `) ||
              sc.startsWith(`${normOwnClass}(`)
            );
          })
          .map((hw) => ({
            id: hw.id,
            date: hw.date,
            dueDate: hw.dueDate,
            className: hw.className,
            subject: hw.subject,
            topic: hw.topic,
            homework: hw.homework,
            teacherName: hw.teacherName,
            createdAt: hw.createdAt,
          }))
      : [];

    const safeAcademics: Partial<AcademicsBundle> = {
      attendance: ownAttendance,
      exams: Array.isArray(rawAcademics?.exams) ? rawAcademics!.exams : [],
      examRoutines: Array.isArray(rawAcademics?.examRoutines) ? rawAcademics!.examRoutines : [],
      weeklyRoutines: safeWeeklyRoutines,
      classHomework: safeClassHomework,
      subjects: Array.isArray(rawAcademics?.subjects) ? rawAcademics!.subjects : [],
      classSubjectMap:
        rawAcademics?.classSubjectMap && typeof rawAcademics.classSubjectMap === 'object'
          ? rawAcademics.classSubjectMap
          : {},
      marks: ownMarks,
    };

    // 4. Public school branding & session info only (zero admin secrets)
    const rawSettings = snapshotMap.get('school_settings') as Partial<SchoolSettings> | undefined;
    const safeSchoolSettings: Partial<SchoolSettings> | null = rawSettings
      ? {
          schoolName: rawSettings.schoolName,
          schoolLogoUrl: rawSettings.schoolLogoUrl,
          eiin: rawSettings.eiin,
          board: rawSettings.board,
          address: rawSettings.address,
          phone: rawSettings.phone,
          email: rawSettings.email,
          website: rawSettings.website,
        }
      : null;

    const rawSession = snapshotMap.get('session_config') as { currentSession?: string } | undefined;

    // 5. Public holidays & official print signature ONLY (strictly strips audit logs & admin secrets)
    const rawAdminCfg = snapshotMap.get('admin_config') as
      | {
          holidays?: unknown[];
          printBranding?: {
            signatureUrl?: string;
            autoIncludeSignature?: boolean;
            principalName?: string;
            principalTitle?: string;
            headerTagline?: string;
          };
        }
      | undefined;
    const safePublicAdminConfig = rawAdminCfg
      ? {
          holidays: Array.isArray(rawAdminCfg.holidays) ? rawAdminCfg.holidays : [],
          printBranding: rawAdminCfg.printBranding
            ? {
                signatureUrl: rawAdminCfg.printBranding.signatureUrl || '',
                autoIncludeSignature: Boolean(rawAdminCfg.printBranding.autoIncludeSignature),
                principalName: rawAdminCfg.printBranding.principalName || '',
                principalTitle: rawAdminCfg.printBranding.principalTitle || '',
                headerTagline: rawAdminCfg.printBranding.headerTagline || '',
              }
            : null,
        }
      : null;

    return NextResponse.json(
      {
        ok: true,
        syncedAt: Date.now(),
        student: ownStudent,
        notices: safeNotices,
        academics: safeAcademics,
        schoolSettings: safeSchoolSettings,
        currentSession: rawSession?.currentSession || null,
        anonymousBloodCounts,
        publicAdminConfig: safePublicAdminConfig,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Live sync error.',
      },
      { status: 500 }
    );
  }
}
