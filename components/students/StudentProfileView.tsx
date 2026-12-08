'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  IdCard,
  GraduationCap,
  Receipt,
  Award,
  Edit3,
  Archive,
  RotateCcw,
  BookOpen,
  Zap,
  Phone,
  MessageSquare,
  MapPin,
  HeartPulse,
  Bus,
  Trophy,
  FileCheck2,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Camera,
  Plus,
  Trash2,
  CheckCircle2,
  Upload,
  Printer,
  Sparkles,
  User,
  FolderCheck,
} from 'lucide-react';
import { FeeTransaction, Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { canAccessView } from '@/lib/rbac';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { StudentIdCardModal } from './StudentIdCardModal';
import { ReportCardModal } from './ReportCardModal';
import { FeeSlipModal } from './FeeSlipModal';
import { CharacterCertificateModal } from './CharacterCertificateModal';
import { QuickFeeCollectModal } from '@/components/fees/QuickFeeCollectModal';
import { ReceiptPrintModal } from '@/components/fees/ReceiptPrintModal';
import { StudentAdmissionModal } from './StudentAdmissionModal';
import {
  formatBDPhoneForWhatsApp,
  getPaymentModeBadgeStyle,
} from '@/components/fees/fees-store';
import {
  ConductType,
  StudentConductNote,
  StudentDocumentRecord,
  StudentsMetaBundle,
  calculateAgeFromDob,
  compressImageFileToDataUrl,
  computeStudentAcademicStats,
  createDefaultDocumentsForStudent,
  getDefaultStudentsMeta,
  getStatusPillStyle,
  loadStudentsMeta,
  saveStudentsMeta,
} from './students-store';

interface StudentProfileViewProps {
  embedded?: boolean;
  onBackToDirectory?: () => void;
}

type ProfileSubTab = 'bio' | 'campus' | 'academic' | 'fees' | 'documents';

const PILL_TRIGGER_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  embedded = false,
  onBackToDirectory,
}) => {
  const {
    students,
    selectedStudent,
    setSelectedStudent,
    updateStudent,
    setActiveView,
    currentUser,
    schoolSettings,
  } = useAcademic();

  const photoInputRef = useRef<HTMLInputElement>(null);
  const [subTab, setSubTab] = useState<ProfileSubTab>('bio');
  const canManageAdmissions = canAccessView(currentUser.role, 'new-admission');
  const canCollectFees = canAccessView(currentUser.role, 'fee-collection');

  useEffect(() => {
    if (!canCollectFees && subTab === 'fees') {
      setSubTab('bio');
    }
  }, [canCollectFees, subTab]);

  // Persistent per-student metadata (conduct logs + document vault)
  const [meta, setMeta] = useState<StudentsMetaBundle>(getDefaultStudentsMeta);
  const [metaHydrated, setMetaHydrated] = useState(false);

  // Modals
  const [showIdCard, setShowIdCard] = useState(false);
  const [showReportCard, setShowReportCard] = useState(false);
  const [showFeeSlip, setShowFeeSlip] = useState(false);
  const [certMode, setCertMode] = useState<'character' | 'tc' | null>(null);
  const [showQuickFee, setShowQuickFee] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [receiptTx, setReceiptTx] = useState<FeeTransaction | null>(null);

  // Conduct form state
  const [conductType, setConductType] = useState<ConductType>('Achievement');
  const [conductTitle, setConductTitle] = useState('');
  const [conductDetail, setConductDetail] = useState('');

  // Custom document state
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocCategory, setNewDocCategory] = useState<StudentDocumentRecord['category']>('Identity');

  useEffect(() => {
    setMeta(loadStudentsMeta());
    setMetaHydrated(true);
  }, []);

  useEffect(() => {
    if (!metaHydrated) return;
    saveStudentsMeta(meta);
  }, [meta, metaHydrated]);

  const safeSelected = selectedStudent || students[0];

  const currentIndex = useMemo(
    () =>
      safeSelected
        ? Math.max(0, students.findIndex((s) => s.id === safeSelected.id))
        : 0,
    [students, safeSelected]
  );

  const student: Student | undefined = students[currentIndex] || safeSelected;
  const academicStats = useMemo(
    () =>
      student
        ? computeStudentAcademicStats(student)
        : { avgMarks: 0, gpa: '0.00', letterGrade: 'N/A', avgAttendance: 0 },
    [student]
  );
  const ageLabel = useMemo(
    () => (student ? calculateAgeFromDob(student.dateOfBirth) : ''),
    [student]
  );

  const studentConducts: StudentConductNote[] = student ? meta.conductLogs[student.id] || [] : [];
  const studentDocs: StudentDocumentRecord[] = useMemo(
    () => (student ? meta.documents[student.id] || createDefaultDocumentsForStudent(student.id) : []),
    [meta.documents, student]
  );

  if (!student) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
        <p className="text-base font-black text-[var(--text-main)]">No Students Enrolled Yet</p>
        <p className="text-xs text-[var(--text-muted)]">
          Add your first student from the Directory to unlock 360° Student Profiles, Smart ID Cards &amp; Fee Ledgers.
        </p>
        <button
          type="button"
          onClick={() => setActiveView('new-admission')}
          className="px-5 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold shadow-md transition-all"
        >
          + Admit First Student
        </button>
      </div>
    );
  }

  const verifiedDocsCount = studentDocs.filter((d) => d.verified).length;
  const feePaidPct =
    student.fees.totalFee > 0
      ? Math.min(100, Math.round((student.fees.paidAmount / student.fees.totalFee) * 100))
      : 100;

  const handleStepStudent = (delta: number) => {
    if (students.length <= 1) return;
    const nextIdx = (currentIndex + delta + students.length) % students.length;
    setSelectedStudent(students[nextIdx]);
  };

  const handleQuickPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 420);
      updateStudent({ ...student, photoUrl: dataUrl });
    } catch {
      alert('Failed to update student photo.');
    }
  };

  const handleToggleArchive = () => {
    const nextStatus: Student['status'] = student.status === 'Active' ? 'Archived' : 'Active';
    updateStudent({ ...student, status: nextStatus });
  };

  const handleWhatsAppGuardian = () => {
    const phone = formatBDPhoneForWhatsApp(student.contact);
    const text = `Assalamu Alaikum! Greetings from ${schoolSettings.schoolName} regarding ${student.name} (ID: ${student.admissionNo}, Class ${student.class}-${student.section}).`;
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleAddConduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!conductTitle.trim()) return;
    const note: StudentConductNote = {
      id: `cnd-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      type: conductType,
      title: conductTitle.trim(),
      detail: conductDetail.trim() || 'Recorded on student academic conduct profile.',
      recordedBy: currentUser.name,
    };
    setMeta((prev) => ({
      ...prev,
      conductLogs: {
        ...prev.conductLogs,
        [student.id]: [note, ...(prev.conductLogs[student.id] || [])],
      },
    }));
    setConductTitle('');
    setConductDetail('');
  };

  const handleDeleteConduct = (noteId: string) => {
    setMeta((prev) => ({
      ...prev,
      conductLogs: {
        ...prev.conductLogs,
        [student.id]: (prev.conductLogs[student.id] || []).filter((n) => n.id !== noteId),
      },
    }));
  };

  const handleToggleDocVerified = (docId: string) => {
    const nextList = studentDocs.map((d) =>
      d.id === docId
        ? {
            ...d,
            verified: !d.verified,
            uploadedAt: !d.verified ? d.uploadedAt || new Date().toISOString().split('T')[0] : d.uploadedAt,
          }
        : d
    );
    setMeta((prev) => ({
      ...prev,
      documents: { ...prev.documents, [student.id]: nextList },
    }));
  };

  const handleAttachDocFile = (docId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const nextList = studentDocs.map((d) =>
        d.id === docId
          ? {
              ...d,
              verified: true,
              fileName: file.name,
              fileUrl: String(reader.result),
              uploadedAt: new Date().toISOString().split('T')[0],
            }
          : d
      );
      setMeta((prev) => ({
        ...prev,
        documents: { ...prev.documents, [student.id]: nextList },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleAddCustomDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle.trim()) return;
    const item: StudentDocumentRecord = {
      id: `${student.id}-doc-${Date.now()}`,
      title: newDocTitle.trim(),
      category: newDocCategory,
      verified: false,
    };
    setMeta((prev) => ({
      ...prev,
      documents: { ...prev.documents, [student.id]: [...studentDocs, item] },
    }));
    setNewDocTitle('');
  };

  const conductBadge = (type: ConductType) => {
    switch (type) {
      case 'Achievement':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30';
      case 'Merit':
        return 'bg-sky-500/15 text-sky-400 border-sky-400/30';
      case 'Advisory':
        return 'bg-amber-500/15 text-amber-400 border-amber-400/30';
      case 'Warning':
        return 'bg-rose-500/15 text-rose-400 border-rose-400/30';
    }
  };

  const allSubTabs: {
    id: ProfileSubTab;
    label: string;
    icon: React.ElementType;
    activeClass: string;
  }[] = [
    {
      id: 'bio',
      label: 'Bio & Family',
      icon: User,
      activeClass: 'bg-sky-500/15 text-sky-400 border-sky-400/40',
    },
    {
      id: 'campus',
      label: 'Medical & Campus',
      icon: HeartPulse,
      activeClass: 'bg-rose-500/15 text-rose-400 border-rose-400/40',
    },
    {
      id: 'academic',
      label: 'Academic & Conduct',
      icon: BookOpen,
      activeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40',
    },
    {
      id: 'fees',
      label: 'Fee Ledger',
      icon: Receipt,
      activeClass: 'bg-amber-500/15 text-amber-400 border-amber-400/40',
    },
    {
      id: 'documents',
      label: `Documents & PDFs (${verifiedDocsCount}/${studentDocs.length})`,
      icon: FolderCheck,
      activeClass: 'bg-violet-500/15 text-violet-400 border-violet-400/40',
    },
  ];
  const subTabs = allSubTabs.filter((t) => !(t.id === 'fees' && !canCollectFees));

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* 1. QUICK STUDENT SWITCHER BAR */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (onBackToDirectory) {
                onBackToDirectory();
              } else {
                setActiveView('all-students');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{embedded ? 'Directory' : 'All Students'}</span>
          </button>

          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
            Student {currentIndex + 1} of {students.length}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-1 md:max-w-md justify-end">
          <button
            type="button"
            onClick={() => handleStepStudent(-1)}
            className="w-9 h-9 rounded-full flex-shrink-0 inline-flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-all"
            title="Previous Student"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex-1 min-w-[200px]">
            <GlassSelect
              value={student.id}
              onChange={(id) => {
                const found = students.find((s) => s.id === id);
                if (found) setSelectedStudent(found);
              }}
              options={students.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.admissionNo}) — Class ${s.class} (${s.section})`,
              }))}
              className={PILL_TRIGGER_CLASS}
              ariaLabel="Switch active student profile"
            />
          </div>

          <button
            type="button"
            onClick={() => handleStepStudent(1)}
            className="w-9 h-9 rounded-full flex-shrink-0 inline-flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-all"
            title="Next Student"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. INDIVIDUAL STUDENT HERO 360° CARD */}
      <div className="glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden space-y-6">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          {/* Portrait + Primary Identity */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="relative flex-shrink-0 group">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden ring-4 ring-emerald-500/25 shadow-xl bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={student.photoUrl}
                  alt={student.name}
                  className="w-full h-full object-cover"
                />
              </div>
              {canManageAdmissions && (
                <>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleQuickPhotoChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[var(--primary)] text-white shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
                    title="Change Student Photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>

            <div className="space-y-2.5 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <h2 className="text-2xl sm:text-3xl font-black text-[var(--text-main)] tracking-tight">
                  {student.name}
                </h2>
                <span
                  className={`px-3 py-0.5 rounded-full text-[11px] font-bold border ${getStatusPillStyle(
                    student.status
                  )}`}
                >
                  ● {student.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] font-bold">
                <span className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 border border-sky-400/25 font-mono">
                  ID: {student.admissionNo}
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-400/25">
                  Class {student.class} ({student.section}) • Roll {student.roll}
                </span>
                <span className="px-3 py-1 rounded-full bg-violet-500/15 text-violet-400 border border-violet-400/25">
                  {student.medium || 'Bangla Medium'} • {student.shift || 'Morning'}
                </span>
                <span className="px-3 py-1 rounded-full bg-rose-500/15 text-rose-400 border border-rose-400/25">
                  Blood: {student.bloodGroup || 'B+'}
                </span>
              </div>

              {/* 4 Compact Live Performance Metrics */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1 text-xs">
                <span className="text-[var(--text-muted)]">
                  GPA: <strong className="font-mono text-emerald-400">{academicStats.gpa} ({academicStats.letterGrade})</strong>
                </span>
                <span className="text-[var(--text-muted)]">•</span>
                <span className="text-[var(--text-muted)]">
                  Attendance: <strong className="font-mono text-sky-400">{academicStats.avgAttendance}%</strong>
                </span>
                {canCollectFees && (
                  <>
                    <span className="text-[var(--text-muted)]">•</span>
                    <span className="text-[var(--text-muted)]">
                      Due:{' '}
                      <strong className={`font-mono ${student.fees.balance > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        ৳{student.fees.balance.toLocaleString()}
                      </strong>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Quick Action Pills */}
          <div className="flex flex-wrap items-center justify-center xl:justify-end gap-2">
            <a
              href={`tel:${student.contact}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </a>
            <button
              type="button"
              onClick={handleWhatsAppGuardian}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => setShowIdCard(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-violet-500/15 text-violet-400 border border-violet-400/35 hover:bg-violet-500 hover:text-white transition-all"
            >
              <IdCard className="w-3.5 h-3.5" />
              <span>ID Card</span>
            </button>
            {canCollectFees && (
              <button
                type="button"
                onClick={() => setShowQuickFee(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md transition-all"
              >
                <Zap className="w-3.5 h-3.5 fill-white" />
                <span>Collect Fee</span>
              </button>
            )}
            {canManageAdmissions && (
              <>
                <button
                  type="button"
                  onClick={() => setShowEditModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] hover:border-[var(--primary)] transition-all"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>Edit Profile</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleArchive}
                  className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-rose-500/10 border border-rose-400/30 text-rose-400 hover:bg-rose-500 hover:text-white transition-all"
                  title={student.status === 'Active' ? 'Move to Archive' : 'Restore to Active'}
                >
                  {student.status === 'Active' ? (
                    <Archive className="w-3.5 h-3.5" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* 5 iOS Segmented Profile Sub-Tabs */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] overflow-x-auto ios-scroll">
          {subTabs.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`flex-1 min-w-max px-4 py-2 rounded-full text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
                  active
                    ? `${t.activeClass} shadow-sm`
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: BIO & FAMILY */}
      {subTab === 'bio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
          {/* Personal & Identity */}
          <div className="lg:col-span-6 glass-panel rounded-3xl overflow-hidden">
            <div className="white-section-bar-sky flex items-center gap-3 px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)]">
              <div className="w-9 h-9 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-black text-sm text-[var(--text-main)]">Personal &amp; Academic Identity</h3>
                <p className="text-[11px] text-[var(--text-muted)]">Official admission register details</p>
              </div>
            </div>

            <div className="p-5 sm:p-6 grid grid-cols-2 gap-3 text-xs">
              {[
                { label: 'Date of Birth', value: `${student.dateOfBirth} (${ageLabel})` },
                { label: 'Gender', value: student.gender },
                { label: 'Blood Group', value: student.bloodGroup || 'B+' },
                { label: 'Religion', value: student.religion || 'Islam' },
                { label: 'Nationality', value: student.nationality || 'Bangladeshi' },
                { label: 'Birth Reg / NID', value: student.birthCertificateNo || 'Verified on file' },
                { label: 'Admission Date', value: student.admissionDate },
                { label: 'Form / Reg No', value: student.formNo || `AF-${student.admissionNo}` },
                { label: 'Academic Session', value: student.academicSession },
                { label: 'Previous School', value: student.previousSchool || 'Direct Intake' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="white-info-tile p-3 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)]/70"
                >
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">
                    {row.label}
                  </span>
                  <span className="font-bold text-[var(--text-main)] mt-0.5 block truncate">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Parents, Guardian & Address */}
          <div className="lg:col-span-6 glass-panel rounded-3xl overflow-hidden">
            <div className="white-section-bar-emerald flex items-center gap-3 px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)]">
              <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-black text-sm text-[var(--text-main)]">Parents, Guardian &amp; Residence</h3>
                <p className="text-[11px] text-[var(--text-muted)]">Verified family contacts &amp; addresses</p>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-sky-500/[0.04] border border-sky-500/20 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-sky-400">Father</span>
                  <p className="font-black text-[var(--text-main)]">{student.fatherName}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {student.fatherOccupation || 'Guardian'} •{' '}
                    <span className="font-mono">{student.fatherPhone || student.contact}</span>
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-violet-500/[0.04] border border-violet-500/20 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-violet-400">Mother</span>
                  <p className="font-black text-[var(--text-main)]">{student.motherName}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {student.motherOccupation || 'Homemaker'} •{' '}
                    <span className="font-mono">{student.motherPhone || student.altContact || 'On file'}</span>
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-500/[0.04] border border-emerald-500/20 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-emerald-400">
                    Primary Guardian ({student.guardianRelation || 'Father'})
                  </span>
                  <p className="font-black text-[var(--text-main)]">{student.guardianName}</p>
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    Primary: {student.contact} • Emergency: {student.emergencyContact || student.contact}
                  </p>
                </div>
                {student.email && (
                  <span className="px-3 py-1 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
                    {student.email}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)]">
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">
                    Present Address
                  </span>
                  <p className="font-semibold text-[var(--text-main)] mt-0.5">{student.address}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)]">
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">
                    Permanent Address
                  </span>
                  <p className="font-semibold text-[var(--text-main)] mt-0.5">
                    {student.permanentAddress || student.address}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: MEDICAL & CAMPUS */}
      {subTab === 'campus' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-fade-in">
          <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-rose-500/25 bg-rose-500/[0.04] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-400">Medical &amp; Allergy Alert</span>
              <div className="w-9 h-9 rounded-full bg-rose-500/15 text-rose-400 flex items-center justify-center">
                <HeartPulse className="w-4 h-4" />
              </div>
            </div>
            <p className="text-sm font-black text-[var(--text-main)]">
              Blood Group: <span className="text-rose-400">{student.bloodGroup || 'B+'}</span>
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {student.medicalNotes || 'No known medical allergies or chronic conditions recorded.'}
            </p>
            <p className="text-xs font-mono font-bold text-[var(--text-main)] pt-1">
              SOS Emergency Contact: {student.emergencyContact || student.contact}
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-sky-500/25 bg-sky-500/[0.04] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-400">Campus Transport &amp; Commute</span>
              <div className="w-9 h-9 rounded-full bg-sky-500/15 text-sky-400 flex items-center justify-center">
                <Bus className="w-4 h-4" />
              </div>
            </div>
            <p className="text-sm font-black text-[var(--text-main)]">
              {student.transportRoute || 'Self / Guardian Drop'}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Shift: {student.shift || 'Morning'} • Medium: {student.medium || 'Bangla Medium'}
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-emerald-500/25 bg-emerald-500/[0.04] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400">House, Clubs &amp; Co-Curricular</span>
              <div className="w-9 h-9 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </div>
            </div>
            <p className="text-sm font-black text-[var(--text-main)]">
              {student.houseOrClub || 'Science Club • Padma House'}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {student.remarks || 'Active participant in campus extracurricular activities.'}
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-amber-500/25 bg-amber-500/[0.04] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400">Scholarship &amp; Tuition Tier</span>
              <div className="w-9 h-9 rounded-full bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <p className="text-sm font-black text-[var(--text-main)]">
              {student.scholarshipTag || 'Standard Tuition'}
            </p>
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-400/35 hover:bg-amber-500 hover:text-white transition-all"
            >
              <Edit3 className="w-3 h-3" />
              <span>Update Campus Info</span>
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: ACADEMIC & CONDUCT */}
      {subTab === 'academic' && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Subject Marks Breakdown */}
            <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
                    Subject Performance &amp; NCTB Grades
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Avg Marks: {academicStats.avgMarks}% • Computed GPA: {academicStats.gpa} ({academicStats.letterGrade})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReportCard(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Report Card</span>
                </button>
              </div>

              <div className="overflow-x-auto ios-scroll">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                      <th className="py-2.5 px-2">Subject</th>
                      <th className="py-2.5 px-2">Teacher</th>
                      <th className="py-2.5 px-2 text-right">Marks</th>
                      <th className="py-2.5 px-2 text-right">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]/70">
                    {student.assignedSubjects.map((sub) => (
                      <tr key={sub.id} className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
                        <td className="py-2.5 px-2">
                          <span className="font-bold text-[var(--text-main)]">{sub.name}</span>
                          <span className="block text-[10px] font-mono text-[var(--text-muted)]">{sub.code}</span>
                        </td>
                        <td className="py-2.5 px-2 text-[var(--text-muted)]">{sub.teacher}</td>
                        <td className="py-2.5 px-2 text-right font-mono font-bold text-[var(--text-main)]">
                          {sub.obtainedMarks ?? '—'} / {sub.maxMarks}
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-400/30">
                            {sub.grade || 'A'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Monthly Attendance Visual Bars */}
            <div className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
                  Monthly Attendance Trend
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Overall session average:{' '}
                  <strong className="text-sky-400 font-mono">{academicStats.avgAttendance}%</strong>
                </p>
              </div>

              <div className="space-y-3">
                {student.attendanceMonthly.map((m) => (
                  <div key={m.month} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--text-main)]">{m.month}</span>
                      <span className="font-mono font-bold text-sky-400">{m.percentage}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
                        style={{ width: `${Math.min(100, m.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Teacher Conduct & Achievement Log */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
                Teacher Conduct, Merit &amp; Achievement Log
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Record individual awards, leadership merits, or behavioral advisories for {student.name}
              </p>
            </div>

            <form onSubmit={handleAddConduct} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-3">
                <GlassSelect
                  value={conductType}
                  onChange={(v) => setConductType(v as ConductType)}
                  options={['Achievement', 'Merit', 'Advisory', 'Warning']}
                  className={PILL_TRIGGER_CLASS}
                  ariaLabel="Conduct note type"
                />
              </div>
              <input
                type="text"
                value={conductTitle}
                onChange={(e) => setConductTitle(e.target.value)}
                placeholder="Note title (e.g. Math Olympiad Winner)"
                className="md:col-span-3 px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
              <input
                type="text"
                value={conductDetail}
                onChange={(e) => setConductDetail(e.target.value)}
                placeholder="Short teacher observation..."
                className="md:col-span-4 px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
              <button
                type="submit"
                className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Note</span>
              </button>
            </form>

            {studentConducts.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                No conduct notes logged yet for {student.name}.
              </p>
            ) : (
              <div className="space-y-2.5">
                {studentConducts.map((note) => (
                  <div
                    key={note.id}
                    className="p-4 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${conductBadge(
                            note.type
                          )}`}
                        >
                          {note.type}
                        </span>
                        <span className="font-bold text-xs text-[var(--text-main)]">{note.title}</span>
                        <span className="text-[10.5px] font-mono text-[var(--text-muted)]">• {note.date}</span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">{note.detail}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">Recorded by {note.recordedBy}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteConduct(note.id)}
                      className="w-7 h-7 rounded-full inline-flex items-center justify-center text-rose-400 hover:bg-rose-500/15 flex-shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: INDIVIDUAL FEE LEDGER (Strictly hidden for Teachers) */}
      {subTab === 'fees' && canCollectFees && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-panel rounded-3xl p-5 border border-sky-500/25 bg-sky-500/[0.04]">
              <span className="text-xs font-bold text-sky-400">Total Session Fee</span>
              <p className="text-2xl font-black font-mono text-sky-400 mt-1">
                ৳{student.fees.totalFee.toLocaleString()}
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5 border border-emerald-500/25 bg-emerald-500/[0.04]">
              <span className="text-xs font-bold text-emerald-400">Paid So Far ({feePaidPct}%)</span>
              <p className="text-2xl font-black font-mono text-emerald-400 mt-1">
                ৳{student.fees.paidAmount.toLocaleString()}
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5 border border-rose-500/25 bg-rose-500/[0.04]">
              <span className="text-xs font-bold text-rose-400">Remaining Balance Due</span>
              <p className="text-2xl font-black font-mono text-rose-400 mt-1">
                ৳{student.fees.balance.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
                  Payment History — {student.name}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {student.feeTransactions.length} verified transactions • Print dual-copy money receipts anytime
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFeeSlip(true)}
                  className="px-3.5 py-2 rounded-full text-xs font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
                >
                  Fee Statement
                </button>
                <button
                  type="button"
                  onClick={() => setShowQuickFee(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md"
                >
                  <Zap className="w-3.5 h-3.5 fill-white" />
                  <span>Collect Payment</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto ios-scroll">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                    <th className="py-2.5 px-3">Receipt No</th>
                    <th className="py-2.5 px-3">Fee Head &amp; Month</th>
                    <th className="py-2.5 px-3">Mode</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3 text-right">Paid</th>
                    <th className="py-2.5 px-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]/70">
                  {student.feeTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[var(--text-muted)]">
                        No payments recorded for this student yet.
                      </td>
                    </tr>
                  ) : (
                    student.feeTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
                        <td className="py-3 px-3 font-mono font-bold text-[var(--primary)]">{tx.receiptNo}</td>
                        <td className="py-3 px-3 text-[var(--text-main)] font-semibold">
                          {tx.feeType} <span className="text-[var(--text-muted)] font-normal">({tx.month})</span>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getPaymentModeBadgeStyle(
                              tx.mode
                            )}`}
                          >
                            {tx.mode}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-[var(--text-muted)]">{tx.date}</td>
                        <td className="py-3 px-3 text-right font-mono font-black text-emerald-400">
                          ৳{tx.paid.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setReceiptTx(tx)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Receipt PDF</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: DOCUMENTS VAULT & OFFICIAL PDFs */}
      {subTab === 'documents' && (
        <div className="space-y-6 animate-fade-in">
          {/* Official Printable Certificates & Documents Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                title: 'Smart Student ID Card',
                desc: 'Front + Back A4 PDF with QR & Blood Group',
                icon: IdCard,
                color: 'text-sky-400 border-sky-400/30 bg-sky-500/[0.05]',
                onClick: () => setShowIdCard(true),
                allowed: true,
              },
              {
                title: 'Character Certificate',
                desc: 'Official testimonial with Principal Signature',
                icon: Award,
                color: 'text-amber-400 border-amber-400/30 bg-amber-500/[0.05]',
                onClick: () => setCertMode('character'),
                allowed: canManageAdmissions,
              },
              {
                title: 'Transfer Certificate (TC)',
                desc: 'Formal TC with leaving date & fee clearance',
                icon: FileCheck2,
                color: 'text-violet-400 border-violet-400/30 bg-violet-500/[0.05]',
                onClick: () => setCertMode('tc'),
                allowed: canManageAdmissions,
              },
              {
                title: 'Academic Report Card',
                desc: 'Subject grades, GPA & attendance statement',
                icon: GraduationCap,
                color: 'text-emerald-400 border-emerald-400/30 bg-emerald-500/[0.05]',
                onClick: () => setShowReportCard(true),
                allowed: true,
              },
            ]
              .filter((c) => c.allowed)
              .map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.onClick}
                  className={`glass-panel rounded-3xl p-5 border text-left hover:scale-[1.01] transition-all space-y-2.5 ${card.color}`}
                >
                  <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-[var(--text-main)]">{card.title}</h4>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{card.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Student Document Checklist Vault */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-sm sm:text-base text-[var(--text-main)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Student Document Verification Vault</span>
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {verifiedDocsCount} of {studentDocs.length} required admission documents verified for {student.name}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {studentDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={!canManageAdmissions}
                      onClick={() => canManageAdmissions && handleToggleDocVerified(doc.id)}
                      className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all disabled:opacity-60 disabled:cursor-default ${
                        doc.verified
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-transparent'
                      }`}
                      title={canManageAdmissions ? 'Toggle Verified Status' : 'Verification managed by School Office'}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    <div>
                      <p className="font-bold text-[var(--text-main)]">{doc.title}</p>
                      <p className="text-[10.5px] text-[var(--text-muted)]">
                        {doc.category}
                        {doc.fileName ? ` • ${doc.fileName}` : ''}
                        {doc.uploadedAt ? ` • Verified ${doc.uploadedAt}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        doc.verified
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30'
                          : 'bg-amber-500/15 text-amber-400 border-amber-400/30'
                      }`}
                    >
                      {doc.verified ? 'Verified' : 'Pending'}
                    </span>
                    {canManageAdmissions && (
                      <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white cursor-pointer transition-all">
                        <Upload className="w-3 h-3" />
                        <span>Attach</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleAttachDocFile(doc.id, f);
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Add Custom Document Requirement (Admin/Office Only) */}
            {canManageAdmissions && (
              <form onSubmit={handleAddCustomDoc} className="flex flex-wrap items-center gap-2.5 pt-2">
                <input
                  type="text"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder="Add custom document (e.g. Scholarship Approval Letter)..."
                  className="flex-1 min-w-[200px] px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                />
                <div className="min-w-[130px]">
                  <GlassSelect
                    value={newDocCategory}
                    onChange={(v) => setNewDocCategory(v as StudentDocumentRecord['category'])}
                    options={['Identity', 'Academic', 'Guardian', 'Medical']}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Document category"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Item</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODALS */}
      <StudentIdCardModal student={student} isOpen={showIdCard} onClose={() => setShowIdCard(false)} />
      <ReportCardModal student={student} isOpen={showReportCard} onClose={() => setShowReportCard(false)} />
      <FeeSlipModal student={student} isOpen={showFeeSlip} onClose={() => setShowFeeSlip(false)} />
      {certMode && (
        <CharacterCertificateModal
          student={student}
          defaultMode={certMode}
          isOpen={true}
          onClose={() => setCertMode(null)}
        />
      )}
      <QuickFeeCollectModal
        student={student}
        isOpen={showQuickFee}
        onClose={() => setShowQuickFee(false)}
        onReceiptReady={(_, tx) => setReceiptTx(tx)}
      />
      <ReceiptPrintModal
        isOpen={Boolean(receiptTx)}
        student={student}
        transaction={receiptTx}
        onClose={() => setReceiptTx(null)}
      />
      <StudentAdmissionModal
        studentToEdit={student}
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
      />
    </div>
  );
};
