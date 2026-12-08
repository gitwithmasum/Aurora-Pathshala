'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Calendar,
  CalendarCheck,
  Award,
  CreditCard,
  Receipt,
  Droplets,
  Library,
  Wrench,
  Bell,
  UserCircle2,
  Sun,
  Sparkles,
  Moon,
  LogOut,
  ChevronDown,
  ChevronUp,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  FileBadge2,
  Clock,
  GraduationCap,
  Grid,
  X,
  RefreshCw,
} from 'lucide-react';
import { ExamRecord, FeeTransaction, NoticeItem, SchoolSettings, Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme-context';
import { AuroraBackground } from '@/components/layout/AuroraBackground';
import { AuroraAnnexView } from '@/components/profile/AuroraAnnexView';
import {
  AcademicsBundle,
  ExamRoutineSlot,
  loadAcademicsBundle,
} from '@/components/academics/academics-store';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import {
  fetchSchoolAttendanceRows,
  subscribeToRowLevelRealtime,
} from '@/lib/supabase/row-sync';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  AnonymousBloodGroupStat,
  buildAnonymousBloodCounts,
  buildScholarAttendanceReport,
  buildScholarCalendarEvents,
  buildScholarExamResults,
  buildScholarExamRoutines,
  buildScholarFeeSummary,
  buildScholarSubjects,
  filterStudentNotices,
  loadScholarLeaves,
  normalizeAdmissionKey,
  resolveOwnScholarRecord,
  saveScholarLeaves,
  ScholarLeaveRequest,
} from './scholar-data';
import { ScholarAdmitCardModal } from './ScholarAdmitCardModal';
import { ScholarFeeReceiptModal } from './ScholarFeeReceiptModal';
import { ScholarDashboardWidgets } from './ScholarDashboardWidgets';
import {
  ScholarBloodSearchTab,
  ScholarLibraryTab,
  ScholarNoticesTab,
  ScholarProfileQuickStrip,
  ScholarUtilitiesTab,
} from './ScholarCampusModules';
import { ScholarFinanceTab } from './ScholarFinanceModules';
import {
  ScholarAttendanceTab,
  ScholarResultsTab,
  ScholarRoutineTab,
  ScholarSubjectsTab,
} from './ScholarAcademicModules';

type ScholarTab =
  | 'home'
  | 'subjects'
  | 'routine'
  | 'attendance'
  | 'results'
  | 'fees'
  | 'receipts'
  | 'blood'
  | 'library'
  | 'utilities'
  | 'notices'
  | 'profile';

interface NavItemConfig {
  id: ScholarTab;
  label: string;
  short: string;
  icon: React.ElementType;
  accent: string;
  badge?: number | string;
}

const ScholarRing: React.FC<{ percent: number; color: string; label: string }> = ({
  percent,
  color,
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <div className="relative w-14 h-14 flex items-center justify-center flex-shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-black/10 dark:text-white/10"
        />
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-[10px] font-black text-[var(--text-main)]">{label}</span>
    </div>
  );
};

export const AuroraScholarWorkspace: React.FC = () => {
  const {
    students,
    notices,
    markNoticeRead,
    schoolSettings,
    currentSession,
    currentUser,
  } = useAcademic();
  const { activeSchool, syncStatus, signOut, isDemoMode } = useAuth();
  const { theme, setTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<ScholarTab>('home');
  const [sidebarCompact, setSidebarCompact] = useState<boolean>(false);
  const [hudOpen, setHudOpen] = useState<boolean>(true);
  const [mobileMoreOpen, setMobileMoreOpen] = useState<boolean>(false);

  // Live Academics bundle (Attendance, Exams, Exam Routines, Marks Ledger, Subjects)
  const [academics, setAcademics] = useState<AcademicsBundle>(() => loadAcademicsBundle());

  // Server-enforced live-synced student payload (bypasses RLS/cache lag & strictly isolates student data)
  const [liveStudent, setLiveStudent] = useState<Student | null>(null);
  const [liveNotices, setLiveNotices] = useState<NoticeItem[] | null>(null);
  const [liveSchoolSettingsPatch, setLiveSchoolSettingsPatch] =
    useState<Partial<SchoolSettings> | null>(null);
  const [liveSessionOverride, setLiveSessionOverride] = useState<string | null>(null);
  const [liveBloodCountsMap, setLiveBloodCountsMap] = useState<Record<string, number> | null>(
    null
  );
  const [isRefreshingLive, setIsRefreshingLive] = useState<boolean>(false);
  const [liveSyncToast, setLiveSyncToast] = useState<string | null>(null);

  // Printable Modals (Admit Card + Money Receipt)
  const [admitModalState, setAdmitModalState] = useState<{
    open: boolean;
    exam: ExamRecord | null;
    slots: ExamRoutineSlot[];
  }>({ open: false, exam: null, slots: [] });
  const [selectedReceiptTx, setSelectedReceiptTx] = useState<FeeTransaction | null>(null);

  const flashLiveToast = useCallback((msg: string) => {
    setLiveSyncToast(msg);
    setTimeout(() => {
      setLiveSyncToast((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  // Pulls strictly THIS student's freshest merged record from server (/api/student/live-sync)
  const pullLiveStudentSync = useCallback(
    async (showNotice = false) => {
      const localBundle = loadAcademicsBundle();

      if (isDemoMode || !activeSchool?.schoolId) {
        setAcademics(localBundle);
        return;
      }

      setIsRefreshingLive(true);
      try {
        const supabase = getSupabaseBrowserClient();
        const sessionRes = supabase ? await supabase.auth.getSession() : null;
        const accessToken = sessionRes?.data?.session?.access_token || '';

        if (accessToken) {
          const res = await fetch('/api/student/live-sync', {
            method: 'GET',
            headers: { Authorization: `Bearer ${accessToken}` },
            cache: 'no-store',
          });
          if (res.ok) {
            const payload = (await res.json()) as {
              ok?: boolean;
              student?: Student | null;
              notices?: NoticeItem[];
              academics?: Partial<AcademicsBundle>;
              schoolSettings?: Partial<SchoolSettings> | null;
              currentSession?: string | null;
              anonymousBloodCounts?: Record<string, number>;
              publicAdminConfig?: {
                holidays?: unknown[];
                printBranding?: {
                  signatureUrl?: string;
                  autoIncludeSignature?: boolean;
                  principalName?: string;
                  principalTitle?: string;
                  headerTagline?: string;
                } | null;
              } | null;
            };

            if (payload.ok) {
              if (payload.student) {
                setLiveStudent(payload.student);
              }
              if (Array.isArray(payload.notices)) {
                setLiveNotices(payload.notices);
              }
              if (payload.schoolSettings) {
                setLiveSchoolSettingsPatch(payload.schoolSettings);
              }
              if (payload.currentSession) {
                setLiveSessionOverride(payload.currentSession);
              }
              if (payload.anonymousBloodCounts) {
                setLiveBloodCountsMap(payload.anonymousBloodCounts);
              }
              if (payload.publicAdminConfig && typeof window !== 'undefined') {
                try {
                  const key = 'aurora-pathshala-admin-config-v1';
                  const existing = JSON.parse(localStorage.getItem(key) || '{}') as Record<
                    string,
                    unknown
                  >;
                  const nextCfg = {
                    ...existing,
                    ...(Array.isArray(payload.publicAdminConfig.holidays)
                      ? { holidays: payload.publicAdminConfig.holidays }
                      : {}),
                    ...(payload.publicAdminConfig.printBranding
                      ? {
                          printBranding: {
                            ...((existing.printBranding as Record<string, unknown>) || {}),
                            ...payload.publicAdminConfig.printBranding,
                          },
                        }
                      : {}),
                  };
                  localStorage.setItem(key, JSON.stringify(nextCfg));
                } catch {
                  // ignore storage errors
                }
              }
              if (payload.academics) {
                setAcademics((prev) => ({
                  ...prev,
                  attendance: payload.academics?.attendance ?? prev.attendance,
                  exams: payload.academics?.exams ?? prev.exams,
                  examRoutines: payload.academics?.examRoutines ?? prev.examRoutines,
                  weeklyRoutines: payload.academics?.weeklyRoutines ?? prev.weeklyRoutines,
                  classHomework: payload.academics?.classHomework ?? prev.classHomework,
                  subjects:
                    payload.academics?.subjects && payload.academics.subjects.length > 0
                      ? payload.academics.subjects
                      : prev.subjects,
                  classSubjectMap:
                    payload.academics?.classSubjectMap &&
                    Object.keys(payload.academics.classSubjectMap).length > 0
                      ? payload.academics.classSubjectMap
                      : prev.classSubjectMap,
                  marks: payload.academics?.marks ?? prev.marks,
                }));
              }
              if (showNotice) {
                flashLiveToast('Live synced from school office');
              }
              return;
            }
          }
        }

        // Fallback if server API unavailable: hydrate from local + row-level attendance
        const remoteAttendance = await fetchSchoolAttendanceRows(activeSchool.schoolId);
        if (remoteAttendance && Object.keys(remoteAttendance).length > 0) {
          setAcademics({
            ...localBundle,
            attendance: { ...localBundle.attendance, ...remoteAttendance },
          });
        } else {
          setAcademics(localBundle);
        }
      } catch {
        setAcademics(localBundle);
      } finally {
        setIsRefreshingLive(false);
      }
    },
    [isDemoMode, activeSchool?.schoolId, flashLiveToast]
  );

  // Realtime Engine: Mount + <300ms Cloud Snapshot WS + <300ms Row-Level WS + Focus + 15s Safety Heartbeat
  useEffect(() => {
    void pullLiveStudentSync(false);

    const unsubSnapshots = onCloudModuleSync(
      ['academics', 'students', 'notices', 'school_settings', 'fees', 'session_config', 'admin_config'],
      () => {
        void pullLiveStudentSync(true);
      }
    );

    const cloudId = !isDemoMode && activeSchool?.schoolId ? activeSchool.schoolId : null;
    const targetAdmNorm = normalizeAdmissionKey(activeSchool?.linkedAdmissionNo);

    const unsubRows = cloudId
      ? subscribeToRowLevelRealtime(cloudId, {
          onStudentUpsert: (remoteStudent) => {
            const matchesMe =
              (targetAdmNorm && normalizeAdmissionKey(remoteStudent.admissionNo) === targetAdmNorm) ||
              (liveStudent && remoteStudent.id === liveStudent.id);
            if (matchesMe) {
              setLiveStudent(remoteStudent);
              flashLiveToast('Profile & fees updated live');
            }
          },
          onNoticeUpsert: () => {
            void pullLiveStudentSync(true);
          },
          onNoticeDelete: () => {
            void pullLiveStudentSync(false);
          },
          onAttendanceUpsert: (attKey, status) => {
            setAcademics((prev) => ({
              ...prev,
              attendance: { ...prev.attendance, [attKey]: status },
            }));
            void pullLiveStudentSync(false);
          },
        })
      : () => {};

    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        void pullLiveStudentSync(false);
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    const intervalId = cloudId
      ? window.setInterval(() => {
          if (document.visibilityState === 'visible') {
            void pullLiveStudentSync(false);
          }
        }, 15000)
      : null;

    return () => {
      unsubSnapshots();
      unsubRows();
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pullLiveStudentSync, isDemoMode, activeSchool?.schoolId, activeSchool?.linkedAdmissionNo]);

  const effectiveSchoolSettings = useMemo<SchoolSettings>(
    () => ({ ...schoolSettings, ...(liveSchoolSettingsPatch || {}) }),
    [schoolSettings, liveSchoolSettingsPatch]
  );
  const effectiveSession = liveSessionOverride || currentSession;

  const schoolCode = activeSchool?.schoolCode || 'DVPS';
  const schoolName = effectiveSchoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala';

  // STRICT SINGLE-STUDENT ISOLATION: Prefer live server-synced student, fallback to local resolver
  const { scholar, isLinkedRecord } = useMemo(() => {
    if (liveStudent) {
      return { scholar: liveStudent, isLinkedRecord: true };
    }
    return resolveOwnScholarRecord({
      students,
      linkedAdmissionNo: activeSchool?.linkedAdmissionNo,
      currentUser,
      schoolSettings: effectiveSchoolSettings,
      currentSession: effectiveSession,
    });
  }, [
    liveStudent,
    students,
    activeSchool?.linkedAdmissionNo,
    currentUser,
    effectiveSchoolSettings,
    effectiveSession,
  ]);

  // Strictly student/parent/all notices (prefer server-filtered liveNotices)
  const scholarNotices = useMemo(
    () => filterStudentNotices(liveNotices ?? notices),
    [liveNotices, notices]
  );
  const unreadScholarNotices = useMemo(
    () => scholarNotices.filter((n) => !n.isRead).length,
    [scholarNotices]
  );

  // Strict class-scoped subjects (teacher display name only — zero HR/contact leakage)
  const scholarSubjects = useMemo(
    () => buildScholarSubjects(scholar, academics),
    [scholar, academics]
  );

  // Strict self-only daily + monthly attendance report
  const attendanceReport = useMemo(
    () => buildScholarAttendanceReport(scholar, academics),
    [scholar, academics]
  );

  // Strict class-scoped exam routines & next exam countdown
  const { exams, routinesByExam, upcomingExams, nextExam } = useMemo(
    () => buildScholarExamRoutines(scholar, academics),
    [scholar, academics]
  );

  // Strict self-only exam results & NCTB 5.00 GPA
  const resultSheets = useMemo(
    () => buildScholarExamResults(scholar, academics, scholarSubjects),
    [scholar, academics, scholarSubjects]
  );
  const latestResult = resultSheets[0] || null;

  // Strict self-only fee & waiver breakdown (no false 100% Paid when totalFee === 0)
  const feeSummary = useMemo(() => buildScholarFeeSummary(scholar), [scholar]);

  // Privacy-Safe anonymous campus blood availability counts (zero names/phones)
  const bloodStats = useMemo<AnonymousBloodGroupStat[]>(() => {
    if (liveBloodCountsMap) {
      const ownNorm = (scholar.bloodGroup || '').trim().toUpperCase().replace(/\s+/g, '');
      return ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((group) => ({
        group,
        count: liveBloodCountsMap[group] || 0,
        isOwnGroup: ownNorm === group,
      }));
    }
    return buildAnonymousBloodCounts(students, scholar.bloodGroup);
  }, [liveBloodCountsMap, students, scholar.bloodGroup]);
  const totalBloodDonors = useMemo(
    () => bloodStats.reduce((sum, b) => sum + b.count, 0),
    [bloodStats]
  );

  // Student-visible Academic Calendar events
  const calendarEvents = useMemo(
    () => buildScholarCalendarEvents(upcomingExams, scholarNotices),
    [upcomingExams, scholarNotices]
  );

  // Strict per-student Leave Requests store
  const [leaves, setLeaves] = useState<ScholarLeaveRequest[]>([]);
  useEffect(() => {
    setLeaves(loadScholarLeaves(schoolCode, scholar.admissionNo));
  }, [schoolCode, scholar.admissionNo]);

  const handleAddLeave = (item: ScholarLeaveRequest) => {
    setLeaves((prev) => {
      const next = [item, ...prev];
      saveScholarLeaves(schoolCode, scholar.admissionNo, next);
      return next;
    });
  };

  const handleDeleteLeave = (id: string) => {
    setLeaves((prev) => {
      const next = prev.filter((x) => x.id !== id);
      saveScholarLeaves(schoolCode, scholar.admissionNo, next);
      return next;
    });
  };

  const openDefaultAdmitCard = () => {
    const defaultExam = exams[0] || null;
    const defaultSlots = defaultExam ? routinesByExam[defaultExam.id] || [] : [];
    setAdmitModalState({ open: true, exam: defaultExam, slots: defaultSlots });
  };

  // Categorized Sidebar Navigation Groups (ZERO Admin / Finance / HR / Backup modules)
  const navGroups: { title: string; dotColor: string; items: NavItemConfig[] }[] = [
    {
      title: 'OVERVIEW',
      dotColor: 'bg-sky-400',
      items: [
        {
          id: 'home',
          label: 'Dashboard',
          short: 'Home',
          icon: LayoutDashboard,
          accent: 'from-sky-500 to-cyan-400',
        },
      ],
    },
    {
      title: 'ACADEMICS',
      dotColor: 'bg-emerald-400',
      items: [
        {
          id: 'subjects',
          label: 'My Subjects',
          short: 'Subjects',
          icon: BookOpen,
          accent: 'from-sky-500 to-blue-500',
          badge: scholarSubjects.length > 0 ? scholarSubjects.length : undefined,
        },
        {
          id: 'routine',
          label: 'Routine & Admit Card',
          short: 'Routine',
          icon: Calendar,
          accent: 'from-indigo-500 to-violet-500',
        },
        {
          id: 'attendance',
          label: 'Attendance & Calendar',
          short: 'Attend',
          icon: CalendarCheck,
          accent: 'from-emerald-500 to-teal-400',
        },
        {
          id: 'results',
          label: 'Results & Marksheet',
          short: 'Results',
          icon: Award,
          accent: 'from-violet-500 to-purple-500',
        },
      ],
    },
    {
      title: 'FINANCE',
      dotColor: 'bg-amber-400',
      items: [
        {
          id: 'fees',
          label: 'Fees & Waivers',
          short: 'Fees',
          icon: CreditCard,
          accent: 'from-amber-500 to-orange-500',
          badge: feeSummary.balance > 0 ? 'Due' : undefined,
        },
        {
          id: 'receipts',
          label: 'Money Receipts',
          short: 'Receipts',
          icon: Receipt,
          accent: 'from-teal-500 to-emerald-500',
          badge: feeSummary.transactions.length > 0 ? feeSummary.transactions.length : undefined,
        },
      ],
    },
    {
      title: 'CAMPUS SERVICES',
      dotColor: 'bg-rose-400',
      items: [
        {
          id: 'blood',
          label: 'Blood Search',
          short: 'Blood',
          icon: Droplets,
          accent: 'from-rose-500 to-red-500',
          badge: totalBloodDonors > 0 ? totalBloodDonors : undefined,
        },
        {
          id: 'library',
          label: 'Library & Study Hub',
          short: 'Library',
          icon: Library,
          accent: 'from-teal-600 to-cyan-500',
        },
        {
          id: 'utilities',
          label: 'Utilities & Leave',
          short: 'Utilities',
          icon: Wrench,
          accent: 'from-cyan-500 to-sky-500',
        },
        {
          id: 'notices',
          label: 'Campus Notices',
          short: 'Notices',
          icon: Bell,
          accent: 'from-blue-500 to-indigo-500',
          badge: unreadScholarNotices > 0 ? unreadScholarNotices : undefined,
        },
        {
          id: 'profile',
          label: 'Smart ID & Profile',
          short: 'Profile',
          icon: UserCircle2,
          accent: 'from-emerald-500 to-cyan-500',
        },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);
  const activeNavObj = allNavItems.find((n) => n.id === activeTab) || allNavItems[0];
  const ActiveIcon = activeNavObj.icon;

  // Highlighted Activity Launcher Tiles (University-Portal clarity + Aurora Glass UI)
  const highlightedTiles: {
    id: ScholarTab;
    title: string;
    subtitle: string;
    icon: React.ElementType;
    gradient: string;
    badge?: string | number;
    onClick?: () => void;
  }[] = [
    {
      id: 'subjects',
      title: 'My Subjects',
      subtitle: `${scholarSubjects.length} class subjects`,
      icon: BookOpen,
      gradient: 'from-sky-500 to-blue-600',
    },
    {
      id: 'routine',
      title: 'Exam Routine',
      subtitle: nextExam
        ? `${nextExam.daysUntil === 0 ? 'Today' : `${nextExam.daysUntil}d`} • ${nextExam.subjectName}`
        : `${exams.length} exam(s)`,
      icon: Calendar,
      gradient: 'from-indigo-500 to-violet-600',
    },
    {
      id: 'receipts',
      title: 'Money Receipts',
      subtitle: `${feeSummary.transactions.length} QR receipt(s)`,
      icon: Receipt,
      gradient: 'from-emerald-500 to-teal-600',
    },
    {
      id: 'results',
      title: 'Results & GPA',
      subtitle: latestResult ? `GPA ${latestResult.gpa} (${latestResult.grade})` : 'NCTB 5.00',
      icon: Award,
      gradient: 'from-violet-500 to-purple-600',
    },
    {
      id: 'fees',
      title: 'Fees & Waivers',
      subtitle: feeSummary.hasBilledFees
        ? feeSummary.balance > 0
          ? `Due ৳${feeSummary.balance.toLocaleString()}`
          : 'All dues cleared'
        : 'No dues billed',
      icon: CreditCard,
      gradient: 'from-amber-500 to-orange-600',
    },
    {
      id: 'attendance',
      title: 'Academic Calendar',
      subtitle: attendanceReport.hasRecords
        ? `${attendanceReport.averagePercent}% attendance`
        : 'Daily & holidays',
      icon: CalendarCheck,
      gradient: 'from-teal-500 to-emerald-600',
    },
    {
      id: 'blood',
      title: 'Blood Search',
      subtitle: `My group: ${scholar.bloodGroup || '—'}`,
      icon: Droplets,
      gradient: 'from-rose-500 to-red-600',
      badge: totalBloodDonors > 0 ? totalBloodDonors : undefined,
    },
    {
      id: 'library',
      title: 'Library & Notes',
      subtitle: `Class ${scholar.class} syllabus`,
      icon: Library,
      gradient: 'from-cyan-600 to-teal-600',
    },
    {
      id: 'utilities',
      title: 'Utilities & Leave',
      subtitle: 'Leave & GPA Calc',
      icon: Wrench,
      gradient: 'from-slate-600 to-sky-700',
    },
    {
      id: 'profile',
      title: 'Smart ID & PIN',
      subtitle: 'Digital ID Pass',
      icon: ShieldCheck,
      gradient: 'from-[#063D3A] to-emerald-600',
    },
  ];

  const handleCycleTheme = () => {
    if (theme === 'white') setTheme('aurora');
    else if (theme === 'aurora') setTheme('ocean');
    else setTheme('white');
  };

  const navigateTo = (tab: ScholarTab) => {
    setActiveTab(tab);
    setMobileMoreOpen(false);
  };

  return (
    <div className="min-h-screen relative flex overflow-x-clip">
      <AuroraBackground />

      {/* ================================================================= */}
      {/* DESKTOP CATEGORIZED COLLAPSIBLE GLASS SIDEBAR (ZERO ADMIN DATA)   */}
      {/* ================================================================= */}
      <aside
        className={`hidden lg:flex fixed top-3 left-3 bottom-3 z-40 flex-col justify-between select-none rounded-[32px] overflow-hidden no-print transition-all duration-300 ${
          sidebarCompact ? 'w-[86px]' : 'w-[262px]'
        }`}
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          backdropFilter: 'blur(14px) saturate(150%)',
          WebkitBackdropFilter: 'blur(14px) saturate(150%)',
          border: '1px solid var(--sidebar-border)',
          boxShadow:
            '0 18px 42px -10px rgba(0, 0, 0, 0.45), inset 0 1px 1px 0 rgba(255, 255, 255, 0.22)',
        }}
      >
        {/* Top Crest + Collapse Toggle + Scholar Mini-Card */}
        <div className="p-3.5 border-b border-[var(--sidebar-border)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            {!sidebarCompact ? (
              <div className="flex items-center justify-center flex-1 pl-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logos/aurora_pathshala_brand.png"
                  alt="Aurora Pathshala"
                  className="h-12 w-auto object-contain filter drop-shadow-[0_4px_14px_rgba(245,158,11,0.35)]"
                />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-2xl overflow-hidden ring-1 ring-amber-400/50 bg-[#000317] mx-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icon.png"
                  alt="Aurora Pathshala"
                  className="w-full h-full object-cover scale-110"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCompact((v) => !v)}
              className={`w-7 h-7 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 flex items-center justify-center flex-shrink-0 transition-colors ${
                sidebarCompact ? 'hidden' : ''
              }`}
              title="Compact Sidebar"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>
          </div>

          {sidebarCompact && (
            <button
              type="button"
              onClick={() => setSidebarCompact(false)}
              className="w-full py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/85 flex items-center justify-center transition-colors"
              title="Expand Sidebar"
            >
              <PanelLeftOpen className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Student Identity Pod */}
          <button
            type="button"
            onClick={() => navigateTo('profile')}
            className={`w-full p-2 rounded-2xl bg-black/30 hover:bg-black/40 border border-white/10 flex items-center gap-2.5 text-left transition-colors ${
              sidebarCompact ? 'justify-center' : ''
            }`}
            title={`${scholar.name} • ${scholar.admissionNo}`}
          >
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-amber-400/60 flex-shrink-0 bg-slate-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={scholar.photoUrl}
                alt={scholar.name}
                className="w-full h-full object-cover"
              />
            </div>
            {!sidebarCompact && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-white truncate leading-tight">
                  {scholar.name}
                </p>
                <p className="text-[10px] font-mono text-cyan-300/90 truncate mt-0.5">
                  {scholar.admissionNo} • Cls {scholar.class} ({scholar.section})
                </p>
              </div>
            )}
          </button>
        </div>

        {/* Categorized Scholar Navigation Groups */}
        <nav className="flex-1 overflow-y-auto ios-scroll p-3 space-y-4">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              {!sidebarCompact && (
                <p className="px-3 pb-0.5 text-[9px] font-black uppercase tracking-widest text-[var(--sidebar-muted)] flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${group.dotColor}`} />
                  <span>{group.title}</span>
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    title={sidebarCompact ? item.label : undefined}
                    className={`w-full flex items-center ${
                      sidebarCompact ? 'justify-center px-1.5 py-2' : 'justify-between px-2.5 py-2'
                    } rounded-2xl text-xs font-bold transition-all ${
                      isActive
                        ? `bg-gradient-to-r ${item.accent} text-white shadow-lg ring-1 ring-white/25`
                        : 'text-[var(--sidebar-text)] hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-white/5 border border-white/10 text-[var(--sidebar-muted)]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      {!sidebarCompact && <span className="truncate">{item.label}</span>}
                    </span>
                    {!sidebarCompact && item.badge !== undefined ? (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-black flex-shrink-0 ${
                          item.badge === 'Due' || item.id === 'notices' || item.id === 'blood'
                            ? 'bg-rose-500 text-white'
                            : 'bg-white/15 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom School Info + Sign Out */}
        <div className="p-3 border-t border-[var(--sidebar-border)] bg-black/15 space-y-2">
          {!sidebarCompact && (
            <div className="px-3 py-2 rounded-2xl bg-black/30 border border-white/10 flex items-center gap-2.5">
              {schoolSettings.schoolLogoUrl && (
                <div className="w-8 h-8 rounded-xl overflow-hidden border border-amber-400/70 flex-shrink-0 bg-slate-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={schoolSettings.schoolLogoUrl}
                    alt={schoolName}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-black text-white truncate">{schoolName}</p>
                <p className="text-[9.5px] font-mono text-emerald-300 flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>
                    {syncStatus === 'synced' ? 'Cloud Live' : 'Scholar OS'} • {currentSession}
                  </span>
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => void signOut()}
            title="Sign Out"
            className="w-full py-2 px-3 rounded-xl text-xs font-bold text-rose-300 hover:bg-rose-500/20 border border-rose-400/25 flex items-center justify-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            {!sidebarCompact && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ================================================================= */}
      {/* MAIN CONTENT VIEWPORT + COLLAPSIBLE DYNAMIC ISLAND TOP HUD        */}
      {/* ================================================================= */}
      <div
        className={`flex-1 flex flex-col min-h-screen relative z-10 w-full min-w-0 max-w-full transition-all duration-300 ${
          sidebarCompact ? 'lg:pl-[102px]' : 'lg:pl-[278px]'
        }`}
      >
        {/* Top Collapsible Scholar HUD */}
        {!hudOpen ? (
          <div className="sticky top-0 z-30 pt-2 pb-1 px-3 flex justify-center pointer-events-none w-full no-print">
            <button
              type="button"
              onClick={() => setHudOpen(true)}
              className="pointer-events-auto glass-island-header rounded-full pl-2 pr-3 py-1.5 flex items-center gap-2 shadow-xl hover:border-[var(--primary)] active:scale-95 transition-all animate-hud-in"
            >
              <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-sky-500 to-emerald-400 text-white flex items-center justify-center">
                <ActiveIcon className="w-3 h-3" />
              </span>
              <span className="text-[11px] font-black text-[var(--text-main)]">
                {activeNavObj.label}
              </span>
              {unreadScholarNotices > 0 && (
                <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                  {unreadScholarNotices}
                </span>
              )}
              <span className="h-3.5 w-[1px] bg-[var(--border-subtle)]" />
              <span className="inline-flex items-center gap-0.5 text-[10px] font-black uppercase text-[var(--primary)]">
                <span>HUD</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        ) : (
          <div className="sticky top-0 z-30 px-2.5 sm:px-6 pt-2.5 sm:pt-3 pb-2 w-full no-print">
            <header className="glass-island-header rounded-full sm:rounded-3xl flex items-center justify-between gap-2 px-3 sm:px-5 py-2 shadow-xl animate-hud-in">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex lg:hidden w-8 h-8 rounded-full overflow-hidden ring-1 ring-cyan-400/50 bg-[#000317] flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icon.png"
                    alt="Aurora Pathshala"
                    className="w-full h-full object-cover scale-110"
                  />
                </div>
                <div className="glass-pill pl-1.5 pr-3 py-1 rounded-full flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-sky-500 to-emerald-400 text-white flex items-center justify-center flex-shrink-0">
                    <ActiveIcon className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-xs font-black text-[var(--text-main)] truncate">
                    {activeNavObj.label}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                {/* 1-Tap Live Cloud Sync Trigger */}
                <button
                  type="button"
                  onClick={() => void pullLiveStudentSync(true)}
                  disabled={isRefreshingLive}
                  className="glass-pill h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[10.5px] font-bold text-[var(--text-main)] hover:border-emerald-400 transition-colors"
                  title="Sync latest updates from School Office"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-emerald-500 ${
                      isRefreshingLive ? 'animate-spin' : ''
                    }`}
                  />
                  <span className="hidden md:inline">
                    {isRefreshingLive ? 'Syncing...' : 'Live'}
                  </span>
                </button>

                {/* Quick Admit Card Button (Desktop) */}
                <button
                  type="button"
                  onClick={openDefaultAdmitCard}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-pill text-[11px] font-bold text-[var(--text-main)] hover:border-[var(--primary)] transition-colors"
                >
                  <FileBadge2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Admit Card</span>
                </button>

                {/* Mobile 1-Tap Theme Cycle */}
                <button
                  type="button"
                  onClick={handleCycleTheme}
                  className="sm:hidden w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[var(--primary)]"
                  aria-label="Cycle theme"
                >
                  {theme === 'white' ? (
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                  ) : theme === 'aurora' ? (
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-sky-400" />
                  )}
                </button>

                {/* Desktop 3-Theme Switcher */}
                <div className="hidden sm:flex items-center glass-pill p-1 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setTheme('white')}
                    className={`p-1.5 rounded-xl transition-all ${
                      theme === 'white'
                        ? 'bg-amber-100 text-amber-600 shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                    title="White Theme"
                  >
                    <Sun className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('aurora')}
                    className={`p-1.5 rounded-xl transition-all ${
                      theme === 'aurora'
                        ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-white shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                    title="Hybrid Aurora Theme"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('ocean')}
                    className={`p-1.5 rounded-xl transition-all ${
                      theme === 'ocean'
                        ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-white shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                    title="Ocean Blue Theme"
                  >
                    <Moon className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Notices Shortcut */}
                <button
                  type="button"
                  onClick={() => navigateTo('notices')}
                  className="glass-pill relative w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-main)]"
                  title="Campus Notices"
                >
                  <Bell className="w-3.5 h-3.5" />
                  {unreadScholarNotices > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                      {unreadScholarNotices}
                    </span>
                  )}
                </button>

                {/* Mobile Sign Out Pill */}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="lg:hidden glass-pill w-8 h-8 rounded-full flex items-center justify-center text-rose-500"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>

                {/* HUD Collapse */}
                <button
                  type="button"
                  onClick={() => setHudOpen(false)}
                  className="glass-pill h-8 px-2 sm:px-2.5 rounded-full flex items-center gap-1 text-[10px] font-black uppercase text-[var(--text-muted)] hover:text-[var(--primary)]"
                  title="Collapse Top HUD"
                >
                  <span className="hidden md:inline">HUD</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </header>
          </div>
        )}

        {/* MAIN SCHOLAR MODULE VIEWPORT */}
        <main className="flex-1 px-3 pt-2 pb-28 sm:p-6 sm:pb-28 lg:p-8 max-w-[1380px] w-full mx-auto min-w-0 space-y-5">
          {/* ==================== TAB: DASHBOARD HOME ==================== */}
          {activeTab === 'home' && (
            <div className="space-y-5 animate-fade-in">
              {/* Royal Emerald & Gold Scholar Hero Card (dark-card-preserve guarantees crisp White Theme contrast!) */}
              <div className="dark-card-preserve rounded-[30px] overflow-hidden border border-amber-400/35 bg-gradient-to-br from-[#063D3A] via-[#07313B] to-[#05232E] text-white shadow-xl relative">
                <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-emerald-400 to-sky-400" />
                <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="relative flex-shrink-0">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-amber-400/80 bg-slate-900 shadow-lg">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={scholar.photoUrl}
                          alt={scholar.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {schoolSettings.schoolLogoUrl && (
                        <div className="w-7 h-7 rounded-lg overflow-hidden border border-amber-300 bg-[#063D3A] absolute -bottom-1.5 -right-1.5 shadow-md">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={schoolSettings.schoolLogoUrl}
                            alt={schoolName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-200 border border-amber-300/40">
                          {schoolName}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400/20 text-emerald-200 border border-emerald-300/40">
                          Session {currentSession}
                        </span>
                        {!isLinkedRecord && (
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-sky-400/20 text-sky-200 border border-sky-300/40">
                            Syncing Class Record
                          </span>
                        )}
                      </div>
                      <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white truncate">
                        Welcome, {scholar.name}
                      </h1>
                      <p className="text-xs font-mono text-emerald-100/90 flex flex-wrap items-center gap-x-2">
                        <span>
                          Class {scholar.class} ({scholar.section})
                        </span>
                        <span>•</span>
                        <span>Roll #{scholar.roll}</span>
                        <span>•</span>
                        <span>ID: {scholar.admissionNo}</span>
                        {scholar.bloodGroup && scholar.bloodGroup !== 'Not Set' && (
                          <>
                            <span>•</span>
                            <span className="text-amber-300 font-bold">{scholar.bloodGroup}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={openDefaultAdmitCard}
                      className="px-4 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition-colors shadow-md"
                    >
                      <FileBadge2 className="w-4 h-4" />
                      <span>Admit Card</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('profile')}
                      className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-cyan-300" />
                      <span>Smart ID Card</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 4 Live Student KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => navigateTo('attendance')}
                  className="glass-panel rounded-3xl p-4 flex items-center justify-between gap-3 text-left hover:border-emerald-400/60 transition-colors"
                >
                  <div>
                    <p className="text-[11px] font-bold text-[var(--text-muted)]">My Attendance</p>
                    <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {attendanceReport.hasRecords ? `${attendanceReport.averagePercent}%` : '—'}
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                      {attendanceReport.currentStreak > 0
                        ? `${attendanceReport.currentStreak}-day streak`
                        : 'Session average'}
                    </p>
                  </div>
                  <ScholarRing
                    percent={attendanceReport.averagePercent}
                    color="#10b981"
                    label={attendanceReport.hasRecords ? `${attendanceReport.averagePercent}%` : '—'}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('results')}
                  className="glass-panel rounded-3xl p-4 flex items-center justify-between gap-3 text-left hover:border-violet-400/60 transition-colors"
                >
                  <div>
                    <p className="text-[11px] font-bold text-[var(--text-muted)]">Latest GPA</p>
                    <p className="text-2xl font-black text-violet-600 dark:text-violet-400 mt-0.5">
                      {latestResult ? latestResult.gpa : '—'}
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                      Grade {latestResult ? latestResult.grade : 'N/A'} • NCTB 5.00
                    </p>
                  </div>
                  <ScholarRing
                    percent={latestResult ? (Number(latestResult.gpa) / 5) * 100 : 0}
                    color="#8b5cf6"
                    label={latestResult ? latestResult.grade : 'N/A'}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('fees')}
                  className="glass-panel rounded-3xl p-4 flex items-center justify-between gap-3 text-left hover:border-amber-400/60 transition-colors"
                >
                  <div>
                    <p className="text-[11px] font-bold text-[var(--text-muted)]">Fees &amp; Dues</p>
                    <p
                      className={`text-2xl font-black mt-0.5 ${
                        !feeSummary.hasBilledFees
                          ? 'text-[var(--text-main)]'
                          : feeSummary.balance > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {!feeSummary.hasBilledFees
                        ? '৳0'
                        : feeSummary.balance > 0
                        ? `৳${feeSummary.balance.toLocaleString()}`
                        : 'Cleared'}
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                      {feeSummary.statusLabel}
                    </p>
                  </div>
                  <ScholarRing
                    percent={feeSummary.hasBilledFees ? feeSummary.paidPercent : 0}
                    color="#f59e0b"
                    label={feeSummary.hasBilledFees ? `${feeSummary.paidPercent}%` : '—'}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('routine')}
                  className="glass-panel rounded-3xl p-4 flex items-center justify-between gap-3 text-left hover:border-sky-400/60 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[var(--text-muted)]">Next Exam</p>
                    <p className="text-xl font-black text-sky-600 dark:text-sky-400 mt-0.5 truncate">
                      {nextExam
                        ? nextExam.daysUntil === 0
                          ? 'Today'
                          : `${nextExam.daysUntil} Days`
                        : 'All Clear'}
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5 truncate">
                      {nextExam ? `${nextExam.subjectName} • Rm ${nextExam.room}` : 'No upcoming slot'}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-400/35 text-indigo-500 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                </button>
              </div>

              {/* HIGHLIGHTED ACTIVITY VISUAL LAUNCHER (University Portal Clarity × Aurora Glass) */}
              <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-[var(--primary)]" />
                    <span>Highlighted Activity</span>
                  </h2>
                  <span className="text-[10.5px] font-bold text-[var(--text-muted)]">
                    Personal Student Hub • 10 Modules
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {highlightedTiles.map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => navigateTo(tile.id)}
                        className="group relative p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--primary)] hover:-translate-y-0.5 active:scale-[0.98] transition-all flex flex-col items-center text-center gap-2.5"
                      >
                        {tile.badge !== undefined && (
                          <span className="absolute top-2.5 right-2.5 min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                            {tile.badge}
                          </span>
                        )}
                        <div
                          className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${tile.gradient} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}
                        >
                          <Icon className="w-6 h-6" />
                        </div>
                        <div className="min-w-0 w-full">
                          <p className="text-xs font-black text-[var(--text-main)] truncate">
                            {tile.title}
                          </p>
                          <p className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                            {tile.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 7 PERSONAL SMART DASHBOARD WIDGETS (100% PRIVACY-ISOLATED) */}
              <ScholarDashboardWidgets
                scholar={scholar}
                schoolCode={schoolCode}
                attendance={attendanceReport}
                latestResult={latestResult}
                feeSummary={feeSummary}
                nextExam={nextExam}
                subjects={scholarSubjects}
                classHomework={academics.classHomework}
                onOpenSmartId={() => navigateTo('profile')}
                onOpenAdmitCard={openDefaultAdmitCard}
                onOpenReportCard={() => navigateTo('results')}
                onOpenFees={() => navigateTo('fees')}
                onOpenLibrary={() => navigateTo('library')}
                onOpenReceipt={(tx) => setSelectedReceiptTx(tx)}
                onOpenReceiptsTab={() => navigateTo('receipts')}
              />

              {/* Campus Circulars (Strictly Student/Parent Filtered) */}
              <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                    <Bell className="w-4 h-4 text-sky-500" />
                    <span>Campus Circulars</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigateTo('notices')}
                    className="text-[11px] font-bold text-[var(--primary)] hover:underline"
                  >
                    View all ({scholarNotices.length}) →
                  </button>
                </div>

                {scholarNotices.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                    No active notices for students right now.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                    {scholarNotices.slice(0, 4).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNoticeRead(n.id);
                          navigateTo('notices');
                        }}
                        className="w-full text-left p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--primary)] transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-[var(--text-main)] truncate">{n.title}</p>
                          <span className="text-[10px] font-mono text-[var(--text-muted)] flex-shrink-0">
                            {n.date}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 mt-1">
                          {n.content}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== DEDICATED FEATURE TABS ==================== */}
          {activeTab === 'subjects' && (
            <ScholarSubjectsTab
              scholar={scholar}
              subjects={scholarSubjects}
              schoolCode={schoolCode}
              currentSession={effectiveSession}
            />
          )}

          {activeTab === 'routine' && (
            <ScholarRoutineTab
              scholar={scholar}
              subjects={scholarSubjects}
              exams={exams}
              routinesByExam={routinesByExam}
              weeklyRoutines={academics.weeklyRoutines}
              upcomingExams={upcomingExams}
              schoolSettings={effectiveSchoolSettings}
              schoolName={schoolName}
              schoolCode={schoolCode}
              currentSession={effectiveSession}
              onOpenAdmitCard={(exam, slots) =>
                setAdmitModalState({ open: true, exam, slots })
              }
            />
          )}

          {activeTab === 'attendance' && (
            <ScholarAttendanceTab
              scholar={scholar}
              attendance={attendanceReport}
              calendarEvents={calendarEvents}
              schoolName={schoolName}
              currentSession={effectiveSession}
              onApplyLeave={() => navigateTo('utilities')}
            />
          )}

          {activeTab === 'results' && (
            <ScholarResultsTab
              scholar={scholar}
              resultSheets={resultSheets}
              subjects={scholarSubjects}
              exams={exams}
              attendance={attendanceReport}
              schoolSettings={effectiveSchoolSettings}
              schoolCode={schoolCode}
              schoolName={schoolName}
              currentSession={effectiveSession}
            />
          )}

          {(activeTab === 'fees' || activeTab === 'receipts') && (
            <ScholarFinanceTab
              scholar={scholar}
              feeSummary={feeSummary}
              schoolSettings={effectiveSchoolSettings}
              schoolCode={schoolCode}
              schoolName={schoolName}
              currentSession={effectiveSession}
              initialSection={activeTab === 'receipts' ? 'receipts' : 'fees'}
              onSelectReceipt={(tx) => setSelectedReceiptTx(tx)}
            />
          )}

          {activeTab === 'blood' && (
            <ScholarBloodSearchTab
              scholar={scholar}
              bloodStats={bloodStats}
              schoolSettings={effectiveSchoolSettings}
              schoolName={schoolName}
            />
          )}

          {activeTab === 'library' && (
            <ScholarLibraryTab
              scholar={scholar}
              subjects={scholarSubjects}
              schoolCode={schoolCode}
            />
          )}

          {activeTab === 'utilities' && (
            <ScholarUtilitiesTab
              scholar={scholar}
              subjects={scholarSubjects}
              leaves={leaves}
              schoolName={schoolName}
              schoolAddress={effectiveSchoolSettings.address}
              currentSession={effectiveSession}
              onAddLeave={handleAddLeave}
              onDeleteLeave={handleDeleteLeave}
            />
          )}

          {activeTab === 'notices' && (
            <ScholarNoticesTab
              notices={scholarNotices}
              scholar={scholar}
              schoolCode={schoolCode}
              schoolName={schoolName}
              onMarkRead={markNoticeRead}
            />
          )}

          {activeTab === 'profile' && (
            <div className="space-y-5 animate-fade-in">
              <ScholarProfileQuickStrip scholar={scholar} />
              <AuroraAnnexView
                initialTab="profile"
                overrideStudent={scholar}
                overrideSchoolSettings={effectiveSchoolSettings}
              />
            </div>
          )}
        </main>
      </div>

      {/* ================================================================= */}
      {/* MOBILE FLOATING iOS GLASS BOTTOM DOCK + MORE LAUNCHER SHEET       */}
      {/* ================================================================= */}
      {mobileMoreOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 backdrop-blur-sm flex items-end p-3 no-print"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full glass-panel rounded-[28px] p-5 space-y-4 shadow-2xl mb-16"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[var(--text-main)]">All Student Services</h3>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[var(--text-main)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {highlightedTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => navigateTo(tile.id)}
                    className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-[var(--border-subtle)] flex flex-col items-center gap-1.5 text-center"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${tile.gradient} text-white flex items-center justify-center`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-bold text-[var(--text-main)] leading-tight">
                      {tile.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Scholar mobile navigation"
        className="fixed bottom-3 left-3 right-3 z-50 lg:hidden no-print"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="mobile-glass-dock rounded-[28px] px-2 py-1.5 flex items-center justify-between gap-1 relative overflow-hidden">
          <div className="absolute top-0 left-5 right-5 h-[1.5px] bg-gradient-to-r from-sky-400/60 via-emerald-400/65 to-amber-400/60 pointer-events-none" />
          {(
            [
              { id: 'home', short: 'Home', icon: LayoutDashboard },
              { id: 'attendance', short: 'Attend', icon: CalendarCheck },
              { id: 'results', short: 'Results', icon: Award },
              { id: 'fees', short: 'Fees', icon: CreditCard },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative flex-1 py-1.5 px-1 rounded-[22px] flex flex-col items-center justify-center gap-0.5 border transition-all active:scale-95 ${
                  isActive
                    ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300 border-sky-400/50 shadow-sm'
                    : 'border-transparent text-[var(--text-muted)]'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                <span className="text-[9.5px] font-extrabold tracking-tight leading-none">
                  {item.short}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMoreOpen((v) => !v)}
            className={`relative flex-1 py-1.5 px-1 rounded-[22px] flex flex-col items-center justify-center gap-0.5 border transition-all active:scale-95 ${
              mobileMoreOpen
                ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border-emerald-400/50 shadow-sm'
                : 'border-transparent text-[var(--text-muted)]'
            }`}
          >
            <Grid className="w-[18px] h-[18px]" />
            <span className="text-[9.5px] font-extrabold tracking-tight leading-none">Apps</span>
          </button>
        </div>
      </nav>

      {/* LIVE SYNC NOTIFICATION TOAST */}
      {liveSyncToast && (
        <div className="fixed top-20 right-4 z-[95] px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-black shadow-xl flex items-center gap-2 animate-fade-in no-print">
          <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
          <span>{liveSyncToast}</span>
        </div>
      )}

      {/* PRINTABLE OFFICIAL QR-VERIFIED ADMIT CARD MODAL */}
      <ScholarAdmitCardModal
        open={admitModalState.open}
        onClose={() => setAdmitModalState((prev) => ({ ...prev, open: false }))}
        scholar={scholar}
        schoolSettings={effectiveSchoolSettings}
        schoolCode={schoolCode}
        schoolName={schoolName}
        currentSession={effectiveSession}
        exam={admitModalState.exam}
        routineSlots={admitModalState.slots}
      />

      {/* PRINTABLE OFFICIAL QR-VERIFIED MONEY RECEIPT MODAL */}
      <ScholarFeeReceiptModal
        transaction={selectedReceiptTx}
        onClose={() => setSelectedReceiptTx(null)}
        scholar={scholar}
        schoolSettings={effectiveSchoolSettings}
        schoolCode={schoolCode}
        schoolName={schoolName}
        currentSession={effectiveSession}
      />
    </div>
  );
};
