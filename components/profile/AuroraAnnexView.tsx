'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  ShieldCheck,
  GraduationCap,
  Users,
  User,
  Building2,
  KeyRound,
  SlidersHorizontal,
  Camera,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Cloud,
  CloudOff,
  RefreshCw,
  LogOut,
  Lock,
  Phone,
  Mail,
  MapPin,
  HeartPulse,
  Bus,
  BookOpen,
  CreditCard,
  Award,
  CalendarCheck,
  Sun,
  Moon,
  UserCheck,
  UserX,
  Plus,
  Send,
  Clock,
  Eye,
  EyeOff,
} from 'lucide-react';
import { SchoolSettings, Student, UserRole } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { PendingApprovalRequest, useAuth } from '@/lib/auth-context';
import { uploadSchoolMedia } from '@/lib/supabase/media-storage';
import { useTheme } from '@/lib/theme-context';
import { GlassSelect } from '@/components/ui/GlassSelect';
import {
  AnnexProfileMeta,
  compressAnnexImage,
  formatShortTime,
  getDefaultAnnexMeta,
  loadAnnexMeta,
  saveAnnexMeta,
} from './profile-store';
import { DigitalSignaturePad } from './DigitalSignaturePad';
import { StudentSmartIdPreview } from './StudentSmartIdPreview';
import { loadAdminConfig, saveAdminConfig } from '@/components/settings/admin-store';
import { flushPendingCloudSnapshots } from '@/lib/supabase/cloud-sync';
import { loadStaffList } from '@/components/staff/staff-store';
import {
  AdminCampusCommandStrip,
  AdminCorrectionInbox,
  AdminExecutiveIdCard,
  AdminFacultyLeaveInbox,
  AdminLiveAuditLogPanel,
  StudentPortalLaunchKit,
} from './AdminExecutiveWidgets';
import {
  TeacherAcademicPulseStrip,
  TeacherLessonDiaryPanel,
} from './TeacherAnnexWidgets';
import {
  AccountantPulseStrip,
  FrontDeskPulseStrip,
  OfficeOperationsDeskPanel,
} from './OfficeAnnexWidgets';
import { AdminTransferPanel } from './AdminTransferPanel';
import { getRoleAccessSummary, getRoleBadgeLabel } from '@/lib/rbac';

interface AuroraAnnexViewProps {
  initialTab?: 'profile' | 'schools' | 'security' | 'preferences';
  overrideStudent?: Student;
  overrideSchoolSettings?: SchoolSettings;
}

type StaffTabKey = 'profile' | 'idcard' | 'schools' | 'security' | 'preferences';
type StudentTabKey = 'overview' | 'guardian' | 'academic' | 'security';

const INPUT_PILL =
  'w-full px-4 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]';

const DEMO_PENDING_REQUESTS: PendingApprovalRequest[] = [
  {
    membershipId: 'demo-req-1',
    userId: 'demo-u-1',
    fullName: 'Farhana Yasmin',
    email: 'farhana.teacher@gmail.com',
    role: 'teacher',
    linkedAdmissionNo: null,
    requestedAt: 'Today, 10:15 AM',
  },
  {
    membershipId: 'demo-req-2',
    userId: 'demo-u-2',
    fullName: 'Tanvir Ahmed',
    email: 'tanvir.accounts@gmail.com',
    role: 'accountant',
    linkedAdmissionNo: null,
    requestedAt: 'Yesterday',
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  school_admin: 'School Admin',
  principal: 'Principal',
  accountant: 'Accountant',
  teacher: 'Faculty Teacher',
  receptionist: 'Front Desk',
  librarian: 'Librarian',
  transport_manager: 'Transport Admin',
  parent: 'Parent / Guardian',
  student: 'Student Scholar',
};

function computeGpaFromSubjects(
  subjects: { percentage?: number; obtainedMarks?: number; maxMarks: number }[]
): string {
  if (!subjects || subjects.length === 0) return '4.85';
  const points: number[] = subjects.map((s): number => {
    const pct =
      typeof s.percentage === 'number'
        ? s.percentage
        : typeof s.obtainedMarks === 'number' && s.maxMarks > 0
        ? (s.obtainedMarks / s.maxMarks) * 100
        : 80;
    if (pct >= 80) return 5.0;
    if (pct >= 70) return 4.0;
    if (pct >= 60) return 3.5;
    if (pct >= 50) return 3.0;
    if (pct >= 40) return 2.0;
    if (pct >= 33) return 1.0;
    return 0.0;
  });
  const avg = points.reduce((a, b) => a + b, 0) / points.length;
  return avg.toFixed(2);
}

export const AuroraAnnexView: React.FC<AuroraAnnexViewProps> = ({
  initialTab,
  overrideStudent,
  overrideSchoolSettings,
}) => {
  const {
    currentUser,
    schoolSettings: ctxSchoolSettings,
    students,
    updateStudent,
    language,
    setLanguage,
    currentSession,
    setActiveView,
  } = useAcademic();
  const schoolSettings = overrideSchoolSettings || ctxSchoolSettings;
  const adminConfigSnapshot = useMemo(() => loadAdminConfig(), []);
  const staffCount = useMemo(() => loadStaffList().length, []);
  const {
    user: authUser,
    activeSchool,
    memberships,
    switchSchool,
    syncStatus,
    isDemoMode,
    openLoginPortal,
    updateAccountProfile,
    changeAccountPassword,
    signOut,
    signOutAllDevices,
    fetchPendingSchoolRequests,
    resolveSchoolMembership,
  } = useAuth();
  const { theme, setTheme } = useTheme();

  // Admins / Principals / Demo Mode can preview all role layouts in 1 click
  const canPreviewRoles =
    isDemoMode ||
    currentUser.role === 'super_admin' ||
    currentUser.role === 'principal' ||
    currentUser.role === 'school_admin';

  const [previewRole, setPreviewRole] = useState<UserRole>(currentUser.role);
  useEffect(() => {
    setPreviewRole(currentUser.role);
  }, [currentUser.role]);

  const effectiveRole: UserRole = canPreviewRoles ? previewRole : currentUser.role;
  const isStudentOrParent = effectiveRole === 'student' || effectiveRole === 'parent';

  // Tab states (auto-focus Security tab if opened via Sidebar -> Password Change)
  const [staffTab, setStaffTab] = useState<StaffTabKey>(initialTab || 'profile');
  const [studentTab, setStudentTab] = useState<StudentTabKey>(
    initialTab === 'security' ? 'security' : 'overview'
  );

  useEffect(() => {
    if (initialTab === 'security') {
      setStaffTab('security');
      setStudentTab('security');
    } else if (initialTab) {
      setStaffTab(initialTab);
    }
  }, [initialTab]);

  // Persisted Annex Metadata
  const metaKey = authUser?.id || currentUser.id || 'default';
  const [meta, setMeta] = useState<AnnexProfileMeta>(getDefaultAnnexMeta);
  const [metaHydrated, setMetaHydrated] = useState(false);

  useEffect(() => {
    setMeta(loadAnnexMeta(metaKey));
    setMetaHydrated(true);
  }, [metaKey]);

  const persistMeta = useCallback(
    (updater: (prev: AnnexProfileMeta) => AnnexProfileMeta) => {
      setMeta((prev) => {
        const next = updater(prev);
        if (metaHydrated) saveAnnexMeta(metaKey, next);
        return next;
      });
    },
    [metaHydrated, metaKey]
  );

  // Staff Profile Edit Form
  const [fullNameInput, setFullNameInput] = useState(currentUser.name);
  const [avatarDraft, setAvatarDraft] = useState(currentUser.avatarUrl);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileToast, setProfileToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const staffAvatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFullNameInput(currentUser.name);
    setAvatarDraft(currentUser.avatarUrl);
  }, [currentUser.name, currentUser.avatarUrl]);

  // School Code copy indicator
  const [copiedCode, setCopiedCode] = useState(false);

  // Principal Pending Join Requests
  const [pendingReqs, setPendingReqs] = useState<PendingApprovalRequest[]>([]);
  const [loadingReqs, setLoadingReqs] = useState(false);

  const loadApprovals = useCallback(async () => {
    if (isDemoMode) {
      setPendingReqs(DEMO_PENDING_REQUESTS);
      return;
    }
    if (!activeSchool?.schoolId) return;
    setLoadingReqs(true);
    const list = await fetchPendingSchoolRequests(activeSchool.schoolId);
    setPendingReqs(list);
    setLoadingReqs(false);
  }, [activeSchool?.schoolId, fetchPendingSchoolRequests, isDemoMode]);

  useEffect(() => {
    if (!isStudentOrParent && staffTab === 'schools') {
      void loadApprovals();
    }
  }, [isStudentOrParent, staffTab, loadApprovals]);

  // Password Change State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [passBusy, setPassBusy] = useState(false);
  const [passMsg, setPassMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Student / Parent Active Child State (Strict isolation for real student/parent logins)
  const isRealStudentLogin =
    !canPreviewRoles && (currentUser.role === 'student' || currentUser.role === 'parent');

  const linkedStudentDefault = useMemo(() => {
    if (activeSchool?.linkedAdmissionNo) {
      const targetRaw = activeSchool.linkedAdmissionNo.trim().toLowerCase();
      const targetNorm = targetRaw.replace(/[^a-z0-9]/g, '');
      const match =
        students.find((s) => (s.admissionNo || '').trim().toLowerCase() === targetRaw) ||
        (targetNorm
          ? students.find(
              (s) => (s.admissionNo || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '') === targetNorm
            )
          : undefined);
      if (match) return match;
    }
    if (isRealStudentLogin) {
      return {
        id: currentUser.id || 'scholar-self',
        admissionNo: activeSchool?.linkedAdmissionNo || 'SCHOLAR',
        name: currentUser.name || 'Student Scholar',
        photoUrl:
          currentUser.avatarUrl ||
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
        fatherName: 'Registered Guardian',
        motherName: 'Registered Guardian',
        guardianName: 'Registered Guardian',
        contact: 'Listed at School Office',
        email: currentUser.email,
        dateOfBirth: 'On File',
        gender: 'Other' as const,
        bloodGroup: 'On File',
        address: schoolSettings.address || 'Campus Records',
        status: 'Active' as const,
        academicSession: currentSession,
        medium: 'Standard',
        shift: 'Morning' as const,
        class: '—',
        section: '—',
        roll: '—',
        admissionDate: new Date().toISOString().split('T')[0],
        fees: {
          totalFee: 0,
          paidAmount: 0,
          balance: 0,
          admissionFee: 0,
          tuitionFee: 0,
          others: 0,
          currency: '৳',
        },
        assignedSubjects: [],
        feeTransactions: [],
        attendanceMonthly: [],
      };
    }
    return students[0];
  }, [
    activeSchool?.linkedAdmissionNo,
    students,
    isRealStudentLogin,
    currentUser,
    schoolSettings.address,
    currentSession,
  ]);

  const [selectedChildId, setSelectedChildId] = useState<string>(linkedStudentDefault?.id || '');
  useEffect(() => {
    if (!students.some((s) => s.id === selectedChildId) && linkedStudentDefault) {
      setSelectedChildId(linkedStudentDefault.id);
    }
  }, [students, selectedChildId, linkedStudentDefault]);

  const activeStudent = useMemo(() => {
    if (isRealStudentLogin && overrideStudent) return overrideStudent;
    if (isRealStudentLogin) return linkedStudentDefault;
    return students.find((s) => s.id === selectedChildId) || linkedStudentDefault;
  }, [isRealStudentLogin, overrideStudent, linkedStudentDefault, students, selectedChildId]);

  // Student Editable Contact + Correction Request
  const [stuContactDraft, setStuContactDraft] = useState(activeStudent?.contact || '');
  const [stuAddressDraft, setStuAddressDraft] = useState(activeStudent?.address || '');
  const [stuSavedMsg, setStuSavedMsg] = useState<string | null>(null);
  const [showCorrectionForm, setShowCorrectionForm] = useState(false);
  const [corrField, setCorrField] = useState('Student Full Name');
  const [corrValue, setCorrValue] = useState('');
  const [corrNote, setCorrNote] = useState('');
  const stuPhotoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeStudent) {
      setStuContactDraft(activeStudent.contact || '');
      setStuAddressDraft(activeStudent.address || '');
    }
  }, [activeStudent]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setProfileToast({ type, text });
    window.setTimeout(() => setProfileToast(null), 3500);
  };

  const handleStaffAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadSchoolMedia(file, {
        schoolId: !isDemoMode ? activeSchool?.schoolId : null,
        folder: 'avatars',
        maxDim: 360,
        preservePng: false,
      });
      setAvatarDraft(uploaded.url);
      await updateAccountProfile({ avatarUrl: uploaded.url });
      showToast(
        'success',
        uploaded.storedInCloud
          ? 'Profile photo uploaded to Cloud Storage!'
          : 'Profile photo updated.'
      );
    } catch {
      try {
        const dataUrl = await compressAnnexImage(file, 360);
        setAvatarDraft(dataUrl);
        await updateAccountProfile({ avatarUrl: dataUrl });
        showToast('success', 'Profile photo updated.');
      } catch {
        showToast('error', 'Could not upload photo.');
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveStaffProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateAccountProfile({
      fullName: fullNameInput.trim() || currentUser.name,
      avatarUrl: avatarDraft,
      phone: meta.phone,
    });
    // ONLY Admin / Principal profile updates sync official Signatory Name & Title to all Staff IDs, Report Cards & Admit Cards!
    const isAdminUpdater =
      effectiveRole === 'super_admin' ||
      effectiveRole === 'principal' ||
      effectiveRole === 'school_admin';
    if (isAdminUpdater) {
      const cfg = loadAdminConfig();
      saveAdminConfig({
        ...cfg,
        printBranding: {
          ...cfg.printBranding,
          principalName: fullNameInput.trim() || cfg.printBranding.principalName,
          principalTitle: meta.designation.trim() || cfg.printBranding.principalTitle,
        },
      });
      void flushPendingCloudSnapshots();
    }
    persistMeta((prev) => ({
      ...prev,
      recentActivity: [
        {
          id: `act-${Date.now()}`,
          title: 'Profile Updated',
          detail: `Saved identity & contact details (${meta.designation})`,
          timestamp: formatShortTime(),
          kind: 'profile' as const,
        },
        ...prev.recentActivity,
      ].slice(0, 12),
    }));
    setSavingProfile(false);
    if (res.ok) {
      showToast(
        'success',
        isDemoMode
          ? 'Profile saved locally (Demo Mode).'
          : 'Profile synced live to Supabase Cloud!'
      );
    } else {
      showToast('error', res.error || 'Could not update profile.');
    }
  };

  const handleCopySchoolCode = () => {
    const code = activeSchool?.schoolCode || 'DVPS-134521';
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const handleResolveApproval = async (membershipId: string, action: 'approve' | 'reject') => {
    const target = pendingReqs.find((r) => r.membershipId === membershipId);
    const res = await resolveSchoolMembership(membershipId, action);
    if (!res.ok) {
      showToast('error', res.error || 'Action failed.');
      return;
    }
    setPendingReqs((prev) => prev.filter((r) => r.membershipId !== membershipId));
    persistMeta((prev) => ({
      ...prev,
      recentActivity: [
        {
          id: `act-${Date.now()}`,
          title: action === 'approve' ? 'Member Approved' : 'Join Request Declined',
          detail: target ? `${target.fullName} (${ROLE_LABELS[target.role]})` : 'Membership updated',
          timestamp: formatShortTime(),
          kind: 'school' as const,
        },
        ...prev.recentActivity,
      ].slice(0, 12),
    }));
    showToast(
      'success',
      action === 'approve'
        ? `${target?.fullName || 'User'} approved for ${schoolSettings.schoolName || activeSchool?.schoolName || 'Campus'}!`
        : 'Join request declined.'
    );
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (newPassword.length < 6) {
      setPassMsg({ type: 'error', text: 'Password / PIN must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassMsg({ type: 'error', text: 'Passwords do not match. Please re-enter.' });
      return;
    }
    setPassBusy(true);
    const res = await changeAccountPassword(newPassword);
    setPassBusy(false);
    if (!res.ok) {
      setPassMsg({ type: 'error', text: res.error || 'Failed to update password.' });
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    persistMeta((prev) => ({
      ...prev,
      recentActivity: [
        {
          id: `act-${Date.now()}`,
          title: isStudentOrParent ? 'Portal PIN Updated' : 'Account Password Changed',
          detail: isDemoMode ? 'Simulated update in Demo Mode' : 'Secured via Supabase Auth',
          timestamp: formatShortTime(),
          kind: 'security' as const,
        },
        ...prev.recentActivity,
      ].slice(0, 12),
    }));
    setPassMsg({
      type: 'success',
      text: isDemoMode
        ? 'Password updated (Demo Mode preview).'
        : 'Password updated securely in Supabase Cloud!',
    });
  };

  const handleSaveStudentContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    updateStudent({
      ...activeStudent,
      contact: stuContactDraft.trim() || activeStudent.contact,
      address: stuAddressDraft.trim() || activeStudent.address,
    });
    setStuSavedMsg('Contact & address updated successfully.');
    window.setTimeout(() => setStuSavedMsg(null), 3000);
  };

  const handleStudentPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeStudent) return;
    try {
      const uploaded = await uploadSchoolMedia(file, {
        schoolId: !isDemoMode ? activeSchool?.schoolId : null,
        folder: 'students',
        maxDim: 420,
        preservePng: false,
      });
      updateStudent({ ...activeStudent, photoUrl: uploaded.url });
      setStuSavedMsg(
        uploaded.storedInCloud
          ? 'Student photo uploaded to Cloud Storage.'
          : 'Student photo updated.'
      );
      window.setTimeout(() => setStuSavedMsg(null), 3000);
    } catch {
      // ignore
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !corrValue.trim()) return;
    persistMeta((prev) => ({
      ...prev,
      correctionRequests: [
        {
          id: `corr-${Date.now()}`,
          studentId: activeStudent.id,
          studentName: activeStudent.name,
          field: corrField,
          requestedValue: corrValue.trim(),
          note: corrNote.trim(),
          submittedAt: formatShortTime(),
          status: 'Submitted',
        },
        ...prev.correctionRequests,
      ],
    }));
    setCorrValue('');
    setCorrNote('');
    setShowCorrectionForm(false);
    setStuSavedMsg('Correction request sent to School Office for review.');
    window.setTimeout(() => setStuSavedMsg(null), 3500);
  };

  // Shared Helpers
  const activeSchools = memberships.filter((m) => m.status === 'active');
  const initials =
    (fullNameInput || 'AP')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'AP';

  const latestAttendancePct = useMemo(() => {
    const arr = activeStudent?.attendanceMonthly || [];
    if (arr.length === 0) return 94;
    return arr[arr.length - 1].percentage;
  }, [activeStudent]);

  const latestGpa = useMemo(
    () => computeGpaFromSubjects(activeStudent?.assignedSubjects || []),
    [activeStudent]
  );

  // =========================================================================
  // RENDER: ROLE PREVIEW BAR (Visible only for Admin / Principal / Demo Mode)
  // =========================================================================
  const RolePreviewBar = canPreviewRoles ? (
    <div className="glass-panel rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 no-print">
      <div className="flex items-center gap-2 text-xs">
        <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-emerald-500 to-cyan-500 text-white flex items-center justify-center shadow-sm flex-shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
        </span>
        <div>
          <p className="font-black text-[var(--text-main)] leading-tight">
            Aurora Annex — Role-Adaptive Preview
          </p>
          <p className="text-[10.5px] text-[var(--text-muted)]">
            Switch perspective to test how Admin, Staff, Student &amp; Parent see their Annex
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-slate-200/75 dark:bg-white/[0.06] border border-[var(--border-subtle)] text-[11px] font-bold">
        {(
          [
            { role: 'super_admin' as UserRole, label: 'Admin' },
            { role: 'teacher' as UserRole, label: 'Teacher' },
            { role: 'student' as UserRole, label: 'Student' },
            { role: 'parent' as UserRole, label: 'Parent' },
          ] as const
        ).map((item) => {
          const active = effectiveRole === item.role;
          const isStu = item.role === 'student' || item.role === 'parent';
          return (
            <button
              key={item.role}
              type="button"
              onClick={() => setPreviewRole(item.role)}
              className={`px-3 py-1 rounded-full transition-all border ${
                active
                  ? isStu
                    ? 'bg-sky-500 text-white border-sky-400 shadow-sm'
                    : 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  // =========================================================================
  // SHARED SECURITY & PREFERENCES PANELS
  // =========================================================================
  const renderPasswordSection = (isPortalPin: boolean) => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Left: Password / PIN Change Form */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[var(--primary)] to-[var(--secondary)] text-white flex items-center justify-center shadow-md">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-[var(--text-main)]">
              {isPortalPin ? 'Change Portal PIN / Password' : 'Update Account Password'}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {isDemoMode
                ? 'Synced automatically with Supabase Auth when signed into Cloud'
                : 'Updates your live Supabase Cloud credentials immediately'}
            </p>
          </div>
        </div>

        {passMsg && (
          <div
            className={`p-3 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
              passMsg.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-400/40 text-emerald-700 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-400/40 text-rose-700 dark:text-rose-200'
            }`}
          >
            {passMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{passMsg.text}</span>
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
              {isPortalPin ? 'New Portal PIN / Password' : 'New Password'}
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className={`${INPUT_PILL} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)]"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
              Confirm New {isPortalPin ? 'PIN / Password' : 'Password'}
            </label>
            <input
              type={showPass ? 'text' : 'password'}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter to confirm"
              className={INPUT_PILL}
            />
          </div>

          <button
            type="submit"
            disabled={passBusy}
            className="w-full py-2.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md transition-all disabled:opacity-55"
          >
            {passBusy
              ? 'Updating Credentials...'
              : isPortalPin
              ? 'Save New Portal PIN'
              : 'Update Cloud Password'}
          </button>
        </form>
      </div>

      {/* Right: Connected Auth Providers & Global Sign Out */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 flex flex-col justify-between">
        <div className="space-y-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)]">
                Connected Login &amp; Sessions
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Enterprise OAuth 2.0 &amp; RLS session protection
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[var(--text-main)]">
                  {isPortalPin ? 'Student ID + PIN Authentication' : 'Google OAuth & Email'}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  {isPortalPin
                    ? `${activeSchool?.schoolCode || 'DVPS'} • ${activeStudent?.admissionNo || 'ADM002'}`
                    : currentUser.email}
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35">
                {isDemoMode ? 'Demo' : 'Verified'}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[var(--text-main)]">Cloud Sync Channel</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  PostgreSQL Multi-Tenant RLS WebSocket
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[var(--primary)]">
                {syncStatus === 'synced' ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Live &lt;300ms</span>
                  </>
                ) : syncStatus === 'demo' ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-amber-500" />
                    <span>Demo Mode</span>
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    <span>Local Cache</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex-1 py-2 px-4 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] hover:border-rose-400 hover:text-rose-500 flex items-center justify-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutAllDevices()}
            className="flex-1 py-2 px-4 rounded-full text-xs font-bold bg-rose-500/15 border border-rose-400/40 text-rose-600 dark:text-rose-300 hover:bg-rose-600 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Sign Out All Devices</span>
          </button>
        </div>
      </div>
    </div>
  );

  const renderPreferencesGrid = (hideFeeAlert = false) => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Appearance & Language */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[var(--primary)]" />
          <span>Personal Appearance &amp; Language</span>
        </h3>

        <div className="space-y-2">
          <p className="text-[11px] font-bold text-[var(--text-muted)]">Glassmorphic Theme</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'white' as const, label: 'White', icon: Sun },
                { id: 'aurora' as const, label: 'Aurora', icon: Sparkles },
                { id: 'ocean' as const, label: 'Ocean', icon: Moon },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`py-2.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    active
                      ? 'bg-[var(--primary)] text-white border-transparent shadow-md'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] hover:border-[var(--primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold text-[var(--text-muted)]">Interface Language</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`py-2 px-3 rounded-full border text-xs font-bold transition-all ${
                language === 'en'
                  ? 'bg-[var(--primary)]/15 text-[var(--primary)] border-[var(--primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
            >
              English (BD)
            </button>
            <button
              type="button"
              onClick={() => setLanguage('bn')}
              className={`py-2 px-3 rounded-full border text-xs font-bold transition-all ${
                language === 'bn'
                  ? 'bg-[var(--primary)]/15 text-[var(--primary)] border-[var(--primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
            >
              বাংলা (Bangla)
            </button>
          </div>
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
        <h3 className="text-sm font-black text-[var(--text-main)]">Smart Alert Preferences</h3>
        {(
          [
            {
              key: 'notifFeeAlerts' as const,
              title: 'Fee Receipt & Due Alerts',
              desc: 'Instant notification when fees are paid or dues approach',
            },
            {
              key: 'notifAttendanceAlerts' as const,
              title: 'Daily Attendance Pulse',
              desc: 'Daily check-in summary & absence alerts',
            },
            {
              key: 'notifUrgentNotices' as const,
              title: 'Urgent Campus Circulars',
              desc: 'Exam routines, holidays & emergency campus announcements',
            },
          ] as const
        )
          .filter((item) => !(hideFeeAlert && item.key === 'notifFeeAlerts'))
          .map((item) => {
          const checked = meta[item.key];
          return (
            <div
              key={item.key}
              className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-bold text-[var(--text-main)]">{item.title}</p>
                <p className="text-[10.5px] text-[var(--text-muted)]">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => persistMeta((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors flex-shrink-0 ${
                  checked ? 'bg-emerald-500' : 'bg-slate-400/50'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    checked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  // =========================================================================
  // PERSONA B: STUDENT / PARENT AURORA ANNEX (Cyan-Sky Scholar Experience)
  // =========================================================================
  if (isStudentOrParent && activeStudent) {
    return (
      <div className="space-y-5 animate-fade-in">
        {RolePreviewBar}

        {/* Cyan-Sky Futuristic Scholar Hero */}
        <div className="dark-card-preserve rounded-[30px] overflow-hidden border border-sky-400/35 bg-gradient-to-br from-[#062033] via-[#09324D] to-[#0A455C] text-white shadow-xl relative">
          <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400" />
          <div className="p-5 sm:p-6 space-y-5">
            {/* Parent Multi-Child Switcher (only shown when role === 'parent') */}
            {effectiveRole === 'parent' && students.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-white/15">
                <span className="text-[11px] font-bold text-sky-200 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Linked Children ({students.length}):</span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {students.map((child) => {
                    const isCurrent = child.id === activeStudent.id;
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => setSelectedChildId(child.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
                          isCurrent
                            ? 'bg-sky-400 text-slate-950 border-sky-200 shadow-md'
                            : 'bg-white/10 text-sky-100 border-white/15 hover:bg-white/20'
                        }`}
                      >
                        {child.name} (Cls {child.class})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative flex-shrink-0">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-cyan-300/60 shadow-lg bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeStudent.photoUrl}
                      alt={activeStudent.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => stuPhotoInputRef.current?.click()}
                    className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-sky-400 text-slate-950 flex items-center justify-center shadow-md hover:scale-105 transition-transform"
                    title="Update Student Photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                  <input
                    ref={stuPhotoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => void handleStudentPhotoChange(e)}
                    className="hidden"
                  />
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-sky-400/20 text-sky-200 border border-sky-300/40">
                      Aurora Annex • {ROLE_LABELS[effectiveRole]}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400/20 text-emerald-300 border border-emerald-400/35">
                      {activeStudent.status}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight truncate">
                    {activeStudent.name}
                  </h2>
                  <p className="text-xs text-sky-100/85 font-mono flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                    <span>Class {activeStudent.class} ({activeStudent.section})</span>
                    <span>•</span>
                    <span>Roll #{activeStudent.roll}</span>
                    <span>•</span>
                    <span>ID: {activeStudent.admissionNo}</span>
                  </p>
                </div>
              </div>

              {/* 3 Live Scholar Pulse KPIs */}
              <div className="grid grid-cols-3 gap-2 sm:gap-2.5 flex-shrink-0">
                <div className="px-3 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center">
                  <p className="text-[10px] text-sky-200 font-bold">Attendance</p>
                  <p className="text-base sm:text-lg font-black text-emerald-300">
                    {latestAttendancePct}%
                  </p>
                </div>
                <div className="px-3 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center">
                  <p className="text-[10px] text-sky-200 font-bold">Latest GPA</p>
                  <p className="text-base sm:text-lg font-black text-amber-300">{latestGpa}</p>
                </div>
                <div className="px-3 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center">
                  <p className="text-[10px] text-sky-200 font-bold">Fee Due</p>
                  <p
                    className={`text-base sm:text-lg font-black ${
                      activeStudent.fees.balance > 0 ? 'text-rose-300' : 'text-emerald-300'
                    }`}
                  >
                    {activeStudent.fees.balance > 0
                      ? `৳${activeStudent.fees.balance.toLocaleString()}`
                      : 'Paid'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Student / Parent 4-Tab Bar */}
        <div className="glass-panel rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto ios-scroll no-print">
          {(
            [
              { id: 'overview' as const, label: 'Overview & Smart ID', icon: GraduationCap },
              { id: 'guardian' as const, label: 'Guardian & Medical', icon: HeartPulse },
              { id: 'academic' as const, label: 'Academic & Fees', icon: Award },
              { id: 'security' as const, label: 'PIN & Preferences', icon: KeyRound },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = studentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStudentTab(tab.id)}
                className={`flex-1 min-w-[140px] py-2 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                  active
                    ? 'bg-sky-500 text-white shadow-md'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {stuSavedMsg && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{stuSavedMsg}</span>
          </div>
        )}

        {/* TAB 1: OVERVIEW & SMART ID */}
        {studentTab === 'overview' && (
          <div className="space-y-5">
            {/* Full-Width Dual-Sided Futuristic PVC Smart ID Showcase (Front + Back) */}
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <StudentSmartIdPreview student={activeStudent} schoolSettings={schoolSettings} />
              {meta.correctionRequests.length > 0 && (
                <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                  <p className="text-[11px] font-black text-[var(--text-main)]">
                    Recent Correction Requests ({meta.correctionRequests.length})
                  </p>
                  {meta.correctionRequests.slice(0, 3).map((req) => (
                    <div
                      key={req.id}
                      className="p-2.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--text-main)] truncate">
                          {req.field} → {req.requestedValue}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)]">{req.submittedAt}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-300">
                        {req.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Official Read-Only Info + Editable Contact */}
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-sky-500" />
                    <span>Official Student Record (Read-Only)</span>
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Locked by School Office to prevent unauthorized edits
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCorrectionForm((p) => !p)}
                  className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/40 hover:bg-amber-500 hover:text-white transition-colors"
                >
                  Request Correction
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {[
                  { label: 'Admission ID', value: activeStudent.admissionNo },
                  { label: 'Academic Session', value: activeStudent.academicSession },
                  { label: 'Class & Section', value: `Class ${activeStudent.class} (${activeStudent.section})` },
                  { label: 'Roll Number', value: `#${activeStudent.roll}` },
                  { label: 'Date of Birth', value: activeStudent.dateOfBirth },
                  { label: 'Medium / Shift', value: `${activeStudent.medium || 'English Version'} • ${activeStudent.shift || 'Morning'}` },
                ].map((f) => (
                  <div
                    key={f.label}
                    className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)]"
                  >
                    <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase">
                      {f.label}
                    </p>
                    <p className="font-bold text-[var(--text-main)] mt-0.5 truncate">{f.value}</p>
                  </div>
                ))}
              </div>

              {/* Inline Correction Request Drawer */}
              {showCorrectionForm && (
                <form
                  onSubmit={handleSubmitCorrection}
                  className="p-4 rounded-2xl bg-amber-500/[0.07] border border-amber-400/35 space-y-2.5 text-xs"
                >
                  <p className="font-black text-amber-700 dark:text-amber-300">
                    Submit Record Correction to School Office
                  </p>
                  <GlassSelect
                    value={corrField}
                    onChange={setCorrField}
                    options={[
                      'Student Full Name',
                      'Date of Birth',
                      'Father / Mother Name',
                      'Blood Group',
                      'Roll / Section',
                    ]}
                    className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold"
                    ariaLabel="Field to correct"
                  />
                  <input
                    type="text"
                    required
                    value={corrValue}
                    onChange={(e) => setCorrValue(e.target.value)}
                    placeholder="Correct value to update..."
                    className={INPUT_PILL}
                  />
                  <input
                    type="text"
                    value={corrNote}
                    onChange={(e) => setCorrNote(e.target.value)}
                    placeholder="Optional note / birth certificate reference..."
                    className={INPUT_PILL}
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCorrectionForm(false)}
                      className="px-3 py-1.5 rounded-full text-[11px] font-bold border border-[var(--border-subtle)] text-[var(--text-muted)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-full text-[11px] font-bold bg-amber-500 text-slate-950 flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send Request</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Editable Contact Info */}
              <form
                onSubmit={handleSaveStudentContact}
                className="pt-3 border-t border-[var(--border-subtle)] space-y-3"
              >
                <p className="text-xs font-black text-[var(--text-main)]">
                  Editable Contact &amp; Residence
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10.5px] font-bold text-[var(--text-muted)] pl-2">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={stuContactDraft}
                      onChange={(e) => setStuContactDraft(e.target.value)}
                      className={INPUT_PILL}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10.5px] font-bold text-[var(--text-muted)] pl-2">
                      Present Address
                    </label>
                    <input
                      type="text"
                      value={stuAddressDraft}
                      onChange={(e) => setStuAddressDraft(e.target.value)}
                      className={INPUT_PILL}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-xs font-bold bg-sky-500 hover:bg-sky-600 text-white shadow-md transition-all"
                >
                  Save Contact Info
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2: GUARDIAN, MEDICAL & TRANSPORT */}
        {studentTab === 'guardian' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
              <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <Users className="w-4 h-4 text-sky-500" />
                <span>Parents &amp; Legal Guardian</span>
              </h3>
              <div className="space-y-2.5 text-xs">
                {[
                  {
                    role: 'Father',
                    name: activeStudent.fatherName,
                    sub: `${activeStudent.fatherOccupation || 'Guardian'} • ${activeStudent.fatherPhone || activeStudent.contact}`,
                  },
                  {
                    role: 'Mother',
                    name: activeStudent.motherName,
                    sub: `${activeStudent.motherOccupation || 'Guardian'} • ${activeStudent.motherPhone || activeStudent.altContact || 'Listed at Office'}`,
                  },
                  {
                    role: 'Emergency Contact',
                    name: activeStudent.guardianName,
                    sub: `${activeStudent.guardianRelation || 'Parent'} • ${activeStudent.emergencyContact || activeStudent.contact}`,
                  },
                ].map((g) => (
                  <div
                    key={g.role}
                    className="p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-[10px] font-black uppercase text-sky-600 dark:text-sky-300">
                        {g.role}
                      </p>
                      <p className="font-bold text-[var(--text-main)]">{g.name}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{g.sub}</p>
                    </div>
                    <Phone className="w-4 h-4 text-[var(--text-muted)] flex-shrink-0" />
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
              <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-rose-500" />
                <span>Health, Address &amp; Campus Transport</span>
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="p-3.5 rounded-2xl bg-rose-500/[0.06] border border-rose-400/25 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase text-rose-600 dark:text-rose-300">
                      Blood Group &amp; Medical Profile
                    </p>
                    <p className="font-bold text-[var(--text-main)] mt-0.5">
                      Blood Group: {activeStudent.bloodGroup || 'O+'}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {activeStudent.medicalNotes || 'No known allergies or chronic conditions recorded.'}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-start gap-2.5">
                  <Bus className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-[var(--text-main)]">School Transport / Bus Route</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {activeStudent.transportRoute || 'Self-Drop / Parent Pickup (No Bus Assigned)'}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-sky-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-[var(--text-main)]">Residential Address</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{activeStudent.address}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ACADEMIC & FEE SNAPSHOT */}
        {studentTab === 'academic' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Academic Subjects & Grades */}
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-sky-500" />
                  <span>Academic Subject Snapshot</span>
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  GPA {latestGpa} / 5.00
                </span>
              </div>
              <div className="space-y-2 text-xs">
                {(activeStudent.assignedSubjects || []).map((subj) => (
                  <div
                    key={subj.id}
                    className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--text-main)] truncate">{subj.name}</p>
                      <p className="text-[10.5px] text-[var(--text-muted)] truncate">
                        {subj.code} • {subj.teacher}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-black text-[var(--text-main)]">
                        {subj.obtainedMarks ?? '—'} / {subj.maxMarks}
                      </p>
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                        Grade {subj.grade || 'A+'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Fee Ledger Snapshot */}
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-500" />
                  <span>Tuition &amp; Fee Ledger ({currentSession})</span>
                </h3>
                <span className="text-xs font-black text-[var(--primary)]">
                  Total ৳{activeStudent.fees.totalFee.toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3.5 rounded-2xl bg-emerald-500/[0.08] border border-emerald-400/30">
                  <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase">
                    Paid Amount
                  </p>
                  <p className="text-lg font-black text-emerald-700 dark:text-emerald-300">
                    ৳{activeStudent.fees.paidAmount.toLocaleString()}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-rose-500/[0.08] border border-rose-400/30">
                  <p className="text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase">
                    Remaining Balance
                  </p>
                  <p className="text-lg font-black text-rose-700 dark:text-rose-300">
                    ৳{activeStudent.fees.balance.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <p className="text-[11px] font-bold text-[var(--text-muted)]">Recent Receipts</p>
                {(activeStudent.feeTransactions || []).slice(0, 4).map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--text-main)] truncate">{tx.feeType}</p>
                      <p className="text-[10px] font-mono text-[var(--text-muted)]">
                        {tx.receiptNo} • {tx.date} • {tx.mode}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-black text-emerald-600 dark:text-emerald-300">
                        ৳{tx.paid.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">{tx.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STUDENT / PARENT PIN & PREFERENCES */}
        {studentTab === 'security' && (
          <div className="space-y-5">
            {renderPasswordSection(true)}
            {renderPreferencesGrid()}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // PERSONA A: ADMIN / PRINCIPAL / STAFF AURORA ANNEX (Executive Emerald-Teal)
  // =========================================================================
  const isPrincipalOrAdmin =
    effectiveRole === 'super_admin' ||
    effectiveRole === 'principal' ||
    effectiveRole === 'school_admin';

  const displayDesignation =
    !isPrincipalOrAdmin && meta.designation === 'Head of Institution / Principal'
      ? ROLE_LABELS[effectiveRole]
      : meta.designation;
  const isAccountant = effectiveRole === 'accountant';
  const isReceptionist = effectiveRole === 'receptionist';
  const isOfficeRole = isAccountant || isReceptionist;

  const displayDepartment =
    !isPrincipalOrAdmin && meta.department === 'Campus Administration'
      ? isAccountant
        ? 'Accounts & Finance'
        : isReceptionist
          ? 'Admissions & Front Desk'
          : 'Academic Faculty'
      : meta.department;
  const effectiveSignatureUrl = isPrincipalOrAdmin
    ? meta.digitalSignatureUrl || adminConfigSnapshot.printBranding.signatureUrl
    : meta.digitalSignatureUrl;
  const hideFeeAlertToggle =
    !isPrincipalOrAdmin && effectiveRole !== 'accountant' && effectiveRole !== 'receptionist';

  return (
    <div className="space-y-5 animate-fade-in">
      {RolePreviewBar}

      {/* Executive Emerald-Teal Aurora Annex Hero (dark-card-preserve fixes White Theme contrast!) */}
      <div className="dark-card-preserve rounded-[30px] overflow-hidden border border-emerald-400/35 bg-gradient-to-br from-[#042322] via-[#073A3B] to-[#0A4D52] text-white shadow-xl relative">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-400" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative flex-shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-emerald-300/60 bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-xl font-black shadow-lg">
                {avatarDraft && !isDemoMode ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarDraft}
                    alt={fullNameInput}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <button
                type="button"
                onClick={() => staffAvatarInputRef.current?.click()}
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md hover:scale-105 transition-transform"
                title="Upload Profile Photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                ref={staffAvatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handleStaffAvatarUpload(e)}
                className="hidden"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-200 border border-amber-400/40">
                  Aurora Annex • {ROLE_LABELS[effectiveRole]}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400/20 text-emerald-200 border border-emerald-300/35">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>{syncStatus === 'synced' ? 'Cloud Live' : 'Demo Workspace'}</span>
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight truncate">
                {fullNameInput}
              </h2>
              <p className="text-xs text-emerald-100/85 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span>{displayDesignation}</span>
                <span>•</span>
                <span className="font-mono text-emerald-200">{currentUser.email}</span>
              </p>
            </div>
          </div>

          {/* Right: School Invite Code & Create/Join STRICTLY for Principal / Admin */}
          {isPrincipalOrAdmin ? (
            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={handleCopySchoolCode}
                className="px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-left transition-colors"
                title="Copy School Join Code"
              >
                <p className="text-[9.5px] uppercase tracking-wider text-emerald-200 font-bold">
                  School Invite Code
                </p>
                <p className="text-xs font-mono font-black flex items-center gap-1.5">
                  <span>{activeSchool?.schoolCode || 'DVPS-134521'}</span>
                  {copiedCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-emerald-200/80" />
                  )}
                </p>
              </button>

              <button
                type="button"
                onClick={openLoginPortal}
                className="px-4 py-2.5 rounded-2xl bg-emerald-400 text-slate-950 hover:bg-emerald-300 text-xs font-black flex items-center gap-1.5 shadow-md transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create / Join School</span>
              </button>
            </div>
          ) : (
            <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-left flex-shrink-0">
              <p className="text-[9.5px] uppercase tracking-wider text-emerald-200 font-bold">
                {isAccountant
                  ? 'Active Finance Campus'
                  : isReceptionist
                    ? 'Active Front Desk Campus'
                    : 'Active Faculty Campus'}
              </p>
              <p className="text-xs font-black truncate max-w-[240px]">
                {schoolSettings.schoolName || activeSchool?.schoolName}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Role-Isolated Pulse Strip: Admin, Accountant, Front Desk, or Faculty */}
      {isPrincipalOrAdmin ? (
        <AdminCampusCommandStrip
          students={students}
          staffCount={staffCount}
          pendingCount={pendingReqs.length}
          correctionCount={meta.correctionRequests.filter((r) => r.status !== 'Reviewed').length}
          onNavigate={(view) => setActiveView(view)}
        />
      ) : isAccountant ? (
        <AccountantPulseStrip students={students} onNavigate={(view) => setActiveView(view)} />
      ) : isReceptionist ? (
        <FrontDeskPulseStrip students={students} onNavigate={(view) => setActiveView(view)} />
      ) : (
        <TeacherAcademicPulseStrip
          students={students}
          assignedClassesCount={meta.assignedClasses.length}
          assignedSubjectsCount={meta.assignedSubjects.length}
          onNavigate={(view) => setActiveView(view)}
        />
      )}

      {/* Admin / Staff 5-Tab Bar */}
      <div className="glass-panel rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto ios-scroll">
        {(
          [
            { id: 'profile' as const, label: 'Profile & Signature', icon: User },
            {
              id: 'idcard' as const,
              label: isPrincipalOrAdmin
                ? 'Executive ID Card'
                : isAccountant
                  ? 'Finance Officer ID'
                  : isReceptionist
                    ? 'Front Desk ID Card'
                    : 'Faculty ID Card',
              icon: ShieldCheck,
            },
            {
              id: 'schools' as const,
              label: isPrincipalOrAdmin
                ? 'Schools & Portal Kit'
                : isAccountant
                  ? 'Campus & Cashbook'
                  : isReceptionist
                    ? 'Campus & Desk Log'
                    : 'Campus & Lesson Diary',
              icon: Building2,
            },
            { id: 'security' as const, label: 'Security & Password', icon: KeyRound },
            {
              id: 'preferences' as const,
              label: isPrincipalOrAdmin ? 'Preferences & Audit' : 'Preferences & Activity',
              icon: SlidersHorizontal,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = staffTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStaffTab(tab.id)}
              className={`flex-1 min-w-[148px] py-2 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                active
                  ? 'bg-[var(--primary)] text-white shadow-md'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {profileToast && (
        <div
          className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            profileToast.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-400/35 text-rose-700 dark:text-rose-200'
          }`}
        >
          {profileToast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{profileToast.text}</span>
        </div>
      )}

      {/* TAB 1: EXECUTIVE PROFILE & OFFICIAL DIGITAL SIGNATURE */}
      {staffTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={handleSaveStaffProfile}
            className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5"
          >
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <User className="w-4 h-4 text-[var(--primary)]" />
              <span>{isPrincipalOrAdmin ? 'Executive Identity & Contact' : 'Faculty Identity & Contact'}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  className={INPUT_PILL}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
                  Official Designation
                </label>
                <input
                  type="text"
                  value={displayDesignation}
                  onChange={(e) =>
                    persistMeta((prev) => ({ ...prev, designation: e.target.value }))
                  }
                  className={INPUT_PILL}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
                  Department
                </label>
                <input
                  type="text"
                  value={displayDepartment}
                  onChange={(e) => persistMeta((prev) => ({ ...prev, department: e.target.value }))}
                  className={INPUT_PILL}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
                  Mobile Number (+880)
                </label>
                <input
                  type="text"
                  value={meta.phone}
                  onChange={(e) => persistMeta((prev) => ({ ...prev, phone: e.target.value }))}
                  className={INPUT_PILL}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
                Verified Email (Google / Cloud)
              </label>
              <div className="px-4 py-2.5 rounded-full border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] text-[var(--text-muted)] text-xs font-mono flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" />
                <span className="truncate">{currentUser.email}</span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
                Short Institutional Bio
              </label>
              <textarea
                rows={3}
                value={meta.bio}
                onChange={(e) => persistMeta((prev) => ({ ...prev, bio: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md transition-all disabled:opacity-55"
            >
              {savingProfile ? 'Syncing to Cloud...' : 'Save Profile to Cloud'}
            </button>
          </form>

          {/* Right: Digital Signature Vault (ONLY Principal/Admin syncs to Official Campus Print Branding!) */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
            <DigitalSignaturePad
              signatureUrl={effectiveSignatureUrl}
              onChange={(dataUrl) => {
                persistMeta((prev) => ({ ...prev, digitalSignatureUrl: dataUrl }));
                if (isPrincipalOrAdmin) {
                  const cfg = loadAdminConfig();
                  saveAdminConfig({
                    ...cfg,
                    printBranding: {
                      ...cfg.printBranding,
                      signatureUrl: dataUrl,
                      autoIncludeSignature: Boolean(dataUrl),
                      principalName: fullNameInput.trim() || cfg.printBranding.principalName,
                      principalTitle: displayDesignation.trim() || cfg.printBranding.principalTitle,
                    },
                  });
                  showToast(
                    'success',
                    dataUrl
                      ? 'Digital signature saved & auto-synced to Report Cards, Smart IDs & Admit Cards!'
                      : 'Digital signature cleared from documents.'
                  );
                } else {
                  showToast(
                    'success',
                    dataUrl
                      ? 'Personal Faculty Signature saved for your Faculty ID Card & Lesson Diary.'
                      : 'Personal Faculty Signature cleared.'
                  );
                }
              }}
            />

            <div className="p-3.5 rounded-2xl bg-[var(--primary)]/[0.08] border border-[var(--primary)]/25 text-[11px] text-[var(--text-main)]">
              {isPrincipalOrAdmin ? (
                <>
                  <strong className="text-[var(--primary)]">Auto-Sync Active:</strong> Any signature
                  drawn or uploaded here is automatically synced to official Report Cards, Smart ID
                  Cards, Admit Cards &amp; Fee Receipts across your campus.
                </>
              ) : (
                <>
                  <strong className="text-[var(--primary)]">Personal Faculty Vault:</strong> Saved
                  privately for your Faculty ID Card &amp; Lesson Diary without modifying the
                  Principal&apos;s official campus signature.
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1B: EXECUTIVE / FACULTY DUAL-SIDED SMART ID CARD */}
      {staffTab === 'idcard' && (
        <AdminExecutiveIdCard
          fullName={fullNameInput}
          roleLabel={ROLE_LABELS[effectiveRole]}
          designation={displayDesignation}
          department={displayDepartment}
          phone={meta.phone}
          email={currentUser.email}
          avatarUrl={!isDemoMode ? avatarDraft : ''}
          initials={initials}
          signatureUrl={effectiveSignatureUrl}
          schoolCode={activeSchool?.schoolCode || 'DVPS'}
          schoolName={schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala'}
          schoolSettings={schoolSettings}
          currentSession={currentSession}
          canCustomizeTheme={isPrincipalOrAdmin}
        />
      )}

      {/* TAB 2: MY SCHOOLS, STUDENT PORTAL LAUNCH KIT (ADMIN) OR LESSON DIARY (TEACHER) */}
      {staffTab === 'schools' && (
        <div className="space-y-5">
          {isPrincipalOrAdmin && (
            <StudentPortalLaunchKit
              schoolCode={activeSchool?.schoolCode || 'DVPS'}
              schoolName={schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala'}
              schoolSettings={schoolSettings}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Active School Workspaces */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[var(--primary)]" />
                  <span>My School Workspaces ({activeSchools.length})</span>
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Switch campuses seamlessly with strict multi-tenant RLS isolation
                </p>
              </div>
              {isPrincipalOrAdmin && (
                <button
                  type="button"
                  onClick={openLoginPortal}
                  className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-[var(--primary)] text-white shadow-sm flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {activeSchools.map((s) => {
                const isSelected = activeSchool?.schoolId === s.schoolId;
                return (
                  <div
                    key={s.membershipId}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                      isSelected
                        ? 'bg-[var(--primary)]/12 border-[var(--primary)]/45'
                        : 'bg-black/[0.03] dark:bg-white/[0.04] border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[var(--text-main)] truncate">
                        {isSelected ? schoolSettings.schoolName || s.schoolName : s.schoolName}
                      </p>
                      <p className="text-[10.5px] font-mono text-[var(--text-muted)]">
                        {isPrincipalOrAdmin ? `Code: ${s.schoolCode} • ` : ''}
                        {ROLE_LABELS[s.role]}
                      </p>
                    </div>
                    {isSelected ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35 flex-shrink-0">
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => switchSchool(s.schoolId)}
                        className="px-3 py-1 rounded-full text-[11px] font-bold border border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white transition-colors flex-shrink-0"
                      >
                        Switch
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Principal Approval Queue OR Teacher Assigned Classes */}
          {isPrincipalOrAdmin ? (
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-500" />
                    <span>Pending Staff &amp; Member Approvals ({pendingReqs.length})</span>
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Approve or decline users who requested access via your School Code
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadApprovals()}
                  className="p-2 rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--primary)] transition-colors"
                  title="Refresh pending requests"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingReqs ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {pendingReqs.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-[var(--border-strong)] text-center space-y-1">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                  <p className="text-xs font-bold text-[var(--text-main)]">All Caught Up!</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    No pending join requests for {schoolSettings.schoolName || activeSchool?.schoolName}.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {pendingReqs.map((req) => (
                    <div
                      key={req.membershipId}
                      className="p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-black text-[var(--text-main)] truncate">
                            {req.fullName}
                          </p>
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                            {ROLE_LABELS[req.role]}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-[var(--text-muted)] truncate">
                          {req.email} • {req.requestedAt}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleResolveApproval(req.membershipId, 'approve')}
                          className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 shadow-sm"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleResolveApproval(req.membershipId, 'reject')}
                          className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-400/35 hover:bg-rose-600 hover:text-white flex items-center gap-1"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>Decline</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : isOfficeRole ? (
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--primary)]" />
                  <span>Assigned Desk &amp; Portal Scope</span>
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-500 border border-emerald-400/30">
                  {getRoleBadgeLabel(effectiveRole)}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                {getRoleAccessSummary(effectiveRole)}
              </p>
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between">
                  <span className="text-[var(--text-muted)] font-semibold">Department</span>
                  <span className="font-black text-[var(--text-main)]">{displayDepartment}</span>
                </div>
                <div className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between">
                  <span className="text-[var(--text-muted)] font-semibold">Authorized Modules</span>
                  <span className="font-black text-emerald-500">
                    {isAccountant ? 'Fees • Ledger • Payroll' : 'Admissions • Enquiries • Counter'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(isAccountant
                    ? ['Fee POS Counter', 'Defaulters', 'Fee Structure', 'Expense Vouchers', 'Salary & Payroll']
                    : ['New Admission', 'Admission Enquiries', 'Student Directory', 'Fee Counter', 'Due Reminders']
                  ).map((mod) => (
                    <span
                      key={mod}
                      className="px-2.5 py-1 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/25 text-[10.5px] font-bold"
                    >
                      {mod}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-[var(--primary)]" />
                <span>Assigned Classes &amp; Teaching Subjects</span>
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <p className="text-[10.5px] font-bold text-[var(--text-muted)] uppercase mb-1.5">
                    Assigned Classes
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {meta.assignedClasses.map((cls) => (
                      <span
                        key={cls}
                        className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35 font-bold"
                      >
                        {cls}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[10.5px] font-bold text-[var(--text-muted)] uppercase mb-1.5">
                    Subjects
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {meta.assignedSubjects.map((sub) => (
                      <span
                        key={sub}
                        className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/35 font-bold"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
          </div>

          {isPrincipalOrAdmin ? (
            <>
              <AdminFacultyLeaveInbox reviewerName={fullNameInput} />
              <AdminCorrectionInbox
                requests={meta.correctionRequests}
                onResolve={(id) => {
                  persistMeta((prev) => ({
                    ...prev,
                    correctionRequests: prev.correctionRequests.map((r) =>
                      r.id === id ? { ...r, status: 'Reviewed' } : r
                    ),
                  }));
                  showToast('success', 'Correction request marked as reviewed.');
                }}
                onDismiss={(id) => {
                  persistMeta((prev) => ({
                    ...prev,
                    correctionRequests: prev.correctionRequests.filter((r) => r.id !== id),
                  }));
                }}
              />
            </>
          ) : isOfficeRole ? (
            <OfficeOperationsDeskPanel
              mode={isAccountant ? 'accountant' : 'receptionist'}
              staffKey={currentUser.email || effectiveRole}
              staffName={fullNameInput}
              staffEmail={currentUser.email}
              schoolName={
                schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala'
              }
            />
          ) : (
            <TeacherLessonDiaryPanel
              teacherKey={currentUser.email || 'teacher'}
              teacherName={fullNameInput}
              teacherEmail={currentUser.email}
              schoolName={schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala'}
              assignedClasses={meta.assignedClasses}
              assignedSubjects={meta.assignedSubjects}
            />
          )}
        </div>
      )}

      {/* TAB 3: SECURITY, PASSWORD & ADMIN-ONLY OWNERSHIP HANDOVER */}
      {staffTab === 'security' && (
        <div className="space-y-5">
          {renderPasswordSection(false)}
          {isPrincipalOrAdmin && (
            <AdminTransferPanel
              schoolId={activeSchool?.schoolId || 'demo-school'}
              schoolName={schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala'}
              currentAdminName={fullNameInput || currentUser.name}
            />
          )}
        </div>
      )}

      {/* TAB 4: PREFERENCES & AUDIT (ADMIN) OR PERSONAL ACTIVITY (TEACHER) */}
      {staffTab === 'preferences' && (
        <div className="space-y-5">
          {renderPreferencesGrid(hideFeeAlertToggle)}
          {isPrincipalOrAdmin ? (
            <AdminLiveAuditLogPanel
              auditLogs={adminConfigSnapshot.auditLogs}
              recentActivity={meta.recentActivity}
              schoolCode={activeSchool?.schoolCode || 'DVPS'}
            />
          ) : (
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[var(--primary)]" />
                    <span>My Recent Account Activity ({meta.recentActivity.length})</span>
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Personal login, profile &amp; security events for your faculty account
                  </p>
                </div>
              </div>
              {meta.recentActivity.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                  No personal account events recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {meta.recentActivity.slice(0, 10).map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--text-main)] truncate">{ev.title}</p>
                        <p className="text-[10.5px] text-[var(--text-muted)] truncate">
                          {ev.detail}
                        </p>
                      </div>
                      <span className="text-[10.5px] font-mono text-[var(--text-muted)] flex-shrink-0">
                        {ev.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
