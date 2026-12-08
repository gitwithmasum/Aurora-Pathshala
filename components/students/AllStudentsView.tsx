'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  UserPlus,
  ArrowUpRight,
  FileSpreadsheet,
  GraduationCap,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { canAccessView } from '@/lib/rbac';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import {
  AdmissionEnquiry,
  EnquiryStatus,
  StudentsMetaBundle,
  getDefaultStudentsMeta,
  loadStudentsMeta,
  saveStudentsMeta,
} from './students-store';
import { StudentsDirectoryTab } from './StudentsDirectoryTab';
import { StudentProfileView } from './StudentProfileView';
import { AdmissionEnquiryTab } from './AdmissionEnquiryTab';
import { PromotionArchiveTab } from './PromotionArchiveTab';
import { SessionReportTab } from './SessionReportTab';
import { StudentAdmissionModal } from './StudentAdmissionModal';
import { StudentIdCardModal } from './StudentIdCardModal';
import { CharacterCertificateModal } from './CharacterCertificateModal';
import { QuickFeeCollectModal } from '@/components/fees/QuickFeeCollectModal';

type StudentsTabKey = 'directory' | 'profile' | 'enquiry' | 'promotion' | 'report';

const VIEW_TO_TAB: Record<string, StudentsTabKey> = {
  'all-students': 'directory',
  'new-admission': 'directory',
  'student-profile': 'profile',
  'admission-enquiry': 'enquiry',
  promotion: 'promotion',
  'passed-out': 'promotion',
  'session-report': 'report',
};

const TAB_TO_VIEW: Record<StudentsTabKey, string> = {
  directory: 'all-students',
  profile: 'student-profile',
  enquiry: 'admission-enquiry',
  promotion: 'promotion',
  report: 'session-report',
};

export const AllStudentsView: React.FC = () => {
  const {
    students,
    currentSession,
    setSelectedStudent,
    activeView,
    setActiveView,
    currentUser,
  } = useAcademic();

  const canManageAdmissions = canAccessView(currentUser.role, 'new-admission');
  const canViewEnquiries = canAccessView(currentUser.role, 'admission-enquiry');
  const canPromoteStudents = canAccessView(currentUser.role, 'promotion');
  const canCollectFees = canAccessView(currentUser.role, 'fee-collection');

  const [meta, setMeta] = useState<StudentsMetaBundle>(getDefaultStudentsMeta);
  const [hydrated, setHydrated] = useState(false);

  // Modals
  const [admissionOpen, setAdmissionOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | undefined>(undefined);
  const [convertingEnquiry, setConvertingEnquiry] = useState<AdmissionEnquiry | null>(null);
  const [feeModalStudent, setFeeModalStudent] = useState<Student | null>(null);
  const [idCardStudents, setIdCardStudents] = useState<Student[]>([]);
  const [tcStudent, setTcStudent] = useState<Student | null>(null);

  const activeTab: StudentsTabKey = VIEW_TO_TAB[activeView] || 'directory';

  useEffect(() => {
    setMeta(loadStudentsMeta());
    setHydrated(true);
    return onCloudModuleSync('students_meta', () => setMeta(loadStudentsMeta()));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveStudentsMeta(meta);
  }, [meta, hydrated]);

  // If navigated via legacy 'new-admission' shortcut, open modal automatically (only if permitted)
  useEffect(() => {
    if (activeView === 'new-admission' && canManageAdmissions) {
      setEditingStudent(undefined);
      setConvertingEnquiry(null);
      setAdmissionOpen(true);
    }
  }, [activeView, canManageAdmissions]);

  const kpis = useMemo(() => {
    const active = students.filter((s) => s.status === 'Active');
    const boys = active.filter((s) => s.gender === 'Male').length;
    const girls = active.filter((s) => s.gender === 'Female').length;
    const dueCount = active.filter((s) => s.fees.balance > 0).length;
    const openEnquiries = meta.enquiries.filter(
      (e) => e.status === 'New' || e.status === 'Follow-Up' || e.status === 'Interview'
    ).length;
    return {
      activeCount: active.length,
      totalCount: students.length,
      boys,
      girls,
      dueCount,
      openEnquiries,
    };
  }, [students, meta.enquiries]);

  const handleTabSwitch = (tab: StudentsTabKey) => {
    setActiveView(TAB_TO_VIEW[tab]);
  };

  const handleOpenProfile = (student: Student) => {
    setSelectedStudent(student);
    setActiveView('student-profile');
  };

  const handleAddEnquiry = (item: AdmissionEnquiry) => {
    setMeta((prev) => ({
      ...prev,
      enquiries: [item, ...prev.enquiries],
    }));
  };

  const handleUpdateEnquiryStatus = (id: string, status: EnquiryStatus) => {
    setMeta((prev) => ({
      ...prev,
      enquiries: prev.enquiries.map((e) => (e.id === id ? { ...e, status } : e)),
    }));
  };

  const handleDeleteEnquiry = (id: string) => {
    setMeta((prev) => ({
      ...prev,
      enquiries: prev.enquiries.filter((e) => e.id !== id),
    }));
  };

  const handleConvertEnquiry = (enq: AdmissionEnquiry) => {
    setEditingStudent(undefined);
    setConvertingEnquiry(enq);
    setAdmissionOpen(true);
  };

  const allTabs: {
    key: StudentsTabKey;
    label: string;
    icon: React.ElementType;
    activeClass: string;
    iconClass: string;
    badge?: number;
  }[] = [
    {
      key: 'directory',
      label: 'All Students',
      icon: Users,
      activeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40',
      iconClass: 'text-emerald-400',
      badge: kpis.activeCount,
    },
    {
      key: 'profile',
      label: 'Student Profile 360°',
      icon: UserCheck,
      activeClass: 'bg-sky-500/15 text-sky-400 border-sky-400/40',
      iconClass: 'text-sky-400',
    },
    {
      key: 'enquiry',
      label: 'Admission Enquiry',
      icon: UserPlus,
      activeClass: 'bg-violet-500/15 text-violet-400 border-violet-400/40',
      iconClass: 'text-violet-400',
      badge: kpis.openEnquiries,
    },
    {
      key: 'promotion',
      label: 'Promotion & Archive',
      icon: ArrowUpRight,
      activeClass: 'bg-amber-500/15 text-amber-400 border-amber-400/40',
      iconClass: 'text-amber-400',
    },
    {
      key: 'report',
      label: 'Session Report',
      icon: FileSpreadsheet,
      activeClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-400/40',
      iconClass: 'text-cyan-400',
    },
  ];
  const tabs = allTabs.filter((t) => {
    if (t.key === 'enquiry' && !canViewEnquiries) return false;
    if (t.key === 'promotion' && !canPromoteStudents) return false;
    return true;
  });

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* UNIFIED TOP HEADER + iOS SEGMENTED CAPSULE BAR */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-sky-500/20 via-emerald-500/20 to-violet-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 flex-shrink-0 shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-[var(--text-main)] tracking-tight">
                  Students &amp; Admissions Command Center
                </h2>
                <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  Session {currentSession}
                </span>
                <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400">
                  360° Individual Profiles
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Student directory, detailed 360° profiles, admission CRM, bulk promotions &amp; official certificates
              </p>
            </div>
          </div>

          {canManageAdmissions && (
            <button
              type="button"
              onClick={() => {
                setEditingStudent(undefined);
                setConvertingEnquiry(null);
                setAdmissionOpen(true);
              }}
              className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition-all self-start md:self-center"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>New Admission</span>
            </button>
          )}
        </div>

        {/* 5 Clean iOS Segmented Capsule Tabs */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] overflow-x-auto ios-scroll">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabSwitch(tab.key)}
                className={`flex-1 min-w-max px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-2 border ${
                  isActive
                    ? `${tab.activeClass} shadow-sm`
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? tab.iconClass : 'opacity-75'}`} />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                      isActive
                        ? 'bg-white/15 text-current'
                        : 'bg-black/10 dark:bg-white/10 text-[var(--text-muted)]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* SPACIOUS iOS TINTED KPI CARDS (Finance/Enquiry cards strictly hidden for Teachers) */}
      {activeTab !== 'profile' && (
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            canViewEnquiries || canCollectFees ? 'xl:grid-cols-4' : 'xl:grid-cols-2'
          } gap-5`}
        >
          <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-emerald-500/25 bg-emerald-500/[0.04] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400">Active Students</span>
              <div className="w-8 h-8 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black font-mono text-emerald-400">
              {kpis.activeCount}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              of {kpis.totalCount} total institutional records
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-sky-500/25 bg-sky-500/[0.04] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-400">Boys / Girls Ratio</span>
              <div className="w-8 h-8 rounded-full bg-sky-500/15 flex items-center justify-center text-sky-400">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black font-mono text-sky-400">
              {kpis.boys} / {kpis.girls}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Active enrollment demographics
            </p>
          </div>

          {canViewEnquiries && (
            <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-violet-500/25 bg-violet-500/[0.04] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-violet-400">Open Enquiries</span>
                <div className="w-8 h-8 rounded-full bg-violet-500/15 flex items-center justify-center text-violet-400">
                  <Sparkles className="w-4 h-4" />
                </div>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black font-mono text-violet-400">
                {kpis.openEnquiries}
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Prospective leads awaiting admission
              </p>
            </div>
          )}

          {canCollectFees && (
            <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-rose-500/25 bg-rose-500/[0.04] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-400">Fee Dues Pending</span>
                <div className="w-8 h-8 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-400">
                  <AlertCircle className="w-4 h-4" />
                </div>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black font-mono text-rose-400">
                {kpis.dueCount}
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Active students with balance &gt; ৳0
              </p>
            </div>
          )}
        </div>
      )}

      {/* ACTIVE TAB WORKSPACE */}
      {activeTab === 'directory' && (
        <StudentsDirectoryTab
          onOpenProfile={handleOpenProfile}
          onEditStudent={(st) => {
            setEditingStudent(st);
            setConvertingEnquiry(null);
            setAdmissionOpen(true);
          }}
          onCollectFee={(st) => setFeeModalStudent(st)}
          onPrintIdCards={(list) => setIdCardStudents(list)}
        />
      )}

      {activeTab === 'profile' && (
        <StudentProfileView
          embedded
          onBackToDirectory={() => handleTabSwitch('directory')}
        />
      )}

      {activeTab === 'enquiry' && canViewEnquiries && (
        <AdmissionEnquiryTab
          enquiries={meta.enquiries}
          onAddEnquiry={handleAddEnquiry}
          onUpdateStatus={handleUpdateEnquiryStatus}
          onDeleteEnquiry={handleDeleteEnquiry}
          onConvertToAdmission={handleConvertEnquiry}
        />
      )}

      {activeTab === 'promotion' && canPromoteStudents && (
        <PromotionArchiveTab
          onOpenProfile={handleOpenProfile}
          onPrintTc={(st) => setTcStudent(st)}
        />
      )}

      {activeTab === 'report' && <SessionReportTab />}

      {/* SHARED MODALS */}
      <StudentAdmissionModal
        isOpen={admissionOpen}
        studentToEdit={editingStudent}
        prefillEnquiry={convertingEnquiry}
        onClose={() => {
          setAdmissionOpen(false);
          setEditingStudent(undefined);
          setConvertingEnquiry(null);
          if (activeView === 'new-admission') {
            setActiveView('all-students');
          }
        }}
        onSaved={(savedStudent) => {
          if (convertingEnquiry) {
            handleUpdateEnquiryStatus(convertingEnquiry.id, 'Admitted');
          }
          setSelectedStudent(savedStudent);
        }}
      />

      {feeModalStudent && (
        <QuickFeeCollectModal
          student={feeModalStudent}
          isOpen={true}
          onClose={() => setFeeModalStudent(null)}
        />
      )}

      <StudentIdCardModal
        students={idCardStudents}
        isOpen={idCardStudents.length > 0}
        onClose={() => setIdCardStudents([])}
      />

      {tcStudent && (
        <CharacterCertificateModal
          student={tcStudent}
          defaultMode="tc"
          isOpen={true}
          onClose={() => setTcStudent(null)}
        />
      )}
    </div>
  );
};
