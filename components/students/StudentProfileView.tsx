'use client';

import React, { useState } from 'react';
import {
  IdCard,
  GraduationCap,
  Receipt,
  Award,
  Edit,
  Archive,
  BookOpen,
  ArrowRight,
  Zap,
  Calendar,
  Phone,
  Mail,
  MapPin,
  CalendarDays,
  UserCheck,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { StatCards } from '@/components/dashboard/StatCards';
import { StudentIdCardModal } from './StudentIdCardModal';
import { ReportCardModal } from './ReportCardModal';
import { FeeSlipModal } from './FeeSlipModal';
import { CharacterCertificateModal } from './CharacterCertificateModal';
import { QuickFeeCollectModal } from '@/components/fees/QuickFeeCollectModal';
import { StudentAdmissionModal } from './StudentAdmissionModal';

export const StudentProfileView: React.FC = () => {
  const { selectedStudent, updateStudent } = useAcademic();

  // Modals state
  const [showIdCard, setShowIdCard] = useState(false);
  const [showReportCard, setShowReportCard] = useState(false);
  const [showFeeSlip, setShowFeeSlip] = useState(false);
  const [showCertificate, setShowCertificate] = useState(false);
  const [showQuickFee, setShowQuickFee] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const handleArchive = () => {
    if (confirm(`Are you sure you want to archive student ${selectedStudent.name}? Record will be preserved in Passed Out / Archive.`)) {
      updateStudent({
        ...selectedStudent,
        status: 'Archived',
      });
      alert('Student record moved to archive safely.');
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      {/* 1. TOP METRIC STATS CARDS */}
      <StatCards />

      {/* 2. STUDENT HERO PROFILE & FEE OVERVIEW GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Student Details Card (lg:col-span-7) */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden">
          {/* Subtle top edge light reflection */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

          {/* Quick Action Button Bar */}
          <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2 pb-4 border-b border-[var(--border-subtle)]">
            <button
              onClick={() => setShowIdCard(true)}
              className="glass-pill flex items-center space-x-1.5 px-3.5 py-1.5 rounded-2xl text-xs font-bold text-blue-500 hover:text-blue-400 hover:shadow-[0_0_15px_rgba(59,130,246,0.35)]"
            >
              <IdCard className="w-3.5 h-3.5" />
              <span>ID Card</span>
            </button>
            <button
              onClick={() => setShowReportCard(true)}
              className="glass-pill flex items-center space-x-1.5 px-3.5 py-1.5 rounded-2xl text-xs font-bold text-emerald-500 hover:text-emerald-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.35)]"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Report Card</span>
            </button>
            <button
              onClick={() => setShowFeeSlip(true)}
              className="glass-pill flex items-center space-x-1.5 px-3.5 py-1.5 rounded-2xl text-xs font-bold text-purple-500 hover:text-purple-400 hover:shadow-[0_0_15px_rgba(168,85,247,0.35)]"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Fee Slip</span>
            </button>
            <button
              onClick={() => setShowCertificate(true)}
              className="glass-pill flex items-center space-x-1.5 px-3.5 py-1.5 rounded-2xl text-xs font-bold text-amber-500 hover:text-amber-400 hover:shadow-[0_0_15px_rgba(245,158,11,0.35)]"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Character Certificate</span>
            </button>
            <button
              onClick={() => setShowEditModal(true)}
              className="glass-pill p-2 rounded-2xl text-blue-400 hover:scale-105 active:scale-95"
              title="Edit Student Info"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleArchive}
              className="glass-pill p-2 rounded-2xl text-rose-400 hover:scale-105 active:scale-95"
              title="Archive Student"
            >
              <Archive className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Student Profile Info Row */}
          <div className="flex flex-col sm:flex-row items-start space-y-4 sm:space-y-0 sm:space-x-6 pt-5">
            {/* Student Photo Column */}
            <div className="flex flex-col items-center flex-shrink-0 mx-auto sm:mx-0">
              <div className="w-28 h-32 sm:w-32 sm:h-36 rounded-3xl overflow-hidden ring-4 ring-emerald-500/30 shadow-2xl relative bg-slate-800 group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedStudent.photoUrl}
                  alt={selectedStudent.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </div>
              <span className="mt-2.5 inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
                {selectedStudent.status}
              </span>
            </div>

            {/* Student Details Fields */}
            <div className="flex-1 space-y-3 w-full">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-[var(--text-main)] tracking-tight">
                  {selectedStudent.name}
                </h2>
                {/* Identification Tags */}
                <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] font-bold">
                  <span className="px-3 py-1 rounded-xl bg-blue-500/15 text-blue-400 border border-blue-500/25 shadow-sm">
                    ID: {selectedStudent.admissionNo}
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 shadow-sm">
                    Class: {selectedStudent.class}
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-teal-500/15 text-teal-400 border border-teal-500/25 shadow-sm">
                    Section: {selectedStudent.section}
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-purple-500/15 text-purple-400 border border-purple-500/25 shadow-sm">
                    Roll: {selectedStudent.roll}
                  </span>
                </div>
              </div>

              {/* Key Details List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 text-xs pt-3 border-t border-[var(--border-subtle)]">
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0 font-medium">Father's Name</span>
                  <span className="text-[var(--text-main)] font-bold">: {selectedStudent.fatherName}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0 font-medium">Mother's Name</span>
                  <span className="text-[var(--text-main)] font-bold">: {selectedStudent.motherName}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0 font-medium">Guardian</span>
                  <span className="text-[var(--text-main)] font-bold">: {selectedStudent.guardianName}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0 font-medium">Contact</span>
                  <span className="text-[var(--text-main)] font-mono font-bold">: {selectedStudent.contact}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0 font-medium">Date of Birth</span>
                  <span className="text-[var(--text-main)] font-mono">: {selectedStudent.dateOfBirth}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0 font-medium">Gender</span>
                  <span className="text-[var(--text-main)] font-bold">: {selectedStudent.gender}</span>
                </div>
                <div className="sm:col-span-2 flex items-start space-x-2 pt-1">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0 font-medium">Address</span>
                  <span className="text-[var(--text-main)] font-medium">: {selectedStudent.address}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Fee Overview Banner (lg:col-span-5) */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between">
          {/* Subtle School Campus Background Image */}
          <div
            className="absolute inset-0 bg-cover bg-center opacity-15 pointer-events-none mix-blend-overlay"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=800&q=80')",
            }}
          />

          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[var(--text-main)]">Fee Overview</h3>
                  <p className="text-[11px] text-[var(--text-muted)] font-medium">Session: {selectedStudent.academicSession}</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-sm">
                Active Cycle
              </span>
            </div>

            {/* 3 Fee Figures in BDT (৳) */}
            <div className="grid grid-cols-3 gap-3 my-5 text-center">
              <div className="p-3.5 rounded-2xl bg-black/10 dark:bg-white/5 border border-[var(--border-subtle)] shadow-inner">
                <span className="text-[10px] font-bold text-[var(--text-muted)] block uppercase tracking-wider">Total Fee</span>
                <span className="text-lg sm:text-xl font-black text-[var(--text-main)]">
                  ৳{selectedStudent.fees.totalFee.toLocaleString()}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 shadow-inner">
                <span className="text-[10px] font-bold text-emerald-400 block uppercase tracking-wider">Paid Amount</span>
                <span className="text-lg sm:text-xl font-black text-emerald-400">
                  ৳{selectedStudent.fees.paidAmount.toLocaleString()}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 shadow-inner">
                <span className="text-[10px] font-bold text-rose-400 block uppercase tracking-wider">Balance</span>
                <span className="text-lg sm:text-xl font-black text-rose-400">
                  ৳{selectedStudent.fees.balance.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Fee Breakdown Pills */}
            <div className="text-xs space-y-2">
              <span className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-wider">Fee Breakdown:</span>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="px-3 py-1 rounded-xl bg-black/10 dark:bg-white/5 border border-[var(--border-subtle)] font-medium text-[var(--text-main)] shadow-sm">
                  Admission Fee: <strong className="text-[var(--primary)] font-bold">৳{selectedStudent.fees.admissionFee}</strong>
                </span>
                <span className="px-3 py-1 rounded-xl bg-black/10 dark:bg-white/5 border border-[var(--border-subtle)] font-medium text-[var(--text-main)] shadow-sm">
                  Tuition Fee: <strong className="text-[var(--primary)] font-bold">৳{selectedStudent.fees.tuitionFee}</strong>
                </span>
                <span className="px-3 py-1 rounded-xl bg-black/10 dark:bg-white/5 border border-[var(--border-subtle)] font-medium text-[var(--text-main)] shadow-sm">
                  Others: <strong className="text-[var(--primary)] font-bold">৳{selectedStudent.fees.others}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Fee Collect Button */}
          <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
            <button
              onClick={() => setShowQuickFee(true)}
              className="w-full py-3 px-5 rounded-2xl font-black text-xs sm:text-sm bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-xl shadow-emerald-600/35 transition-all duration-300 flex items-center justify-center space-x-2 group hover:scale-[1.02] active:scale-95"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>Quick Fee Collect</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. ASSIGNED SUBJECTS (6) TABLE */}
      <div className="glass-panel rounded-3xl p-5 sm:p-7">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center space-x-2.5">
            <BookOpen className="w-5 h-5 text-[var(--primary)]" />
            <h3 className="font-black text-base sm:text-lg text-[var(--text-main)]">
              Assigned Subjects ({selectedStudent.assignedSubjects.length})
            </h3>
          </div>
          <button
            onClick={() => alert('Viewing all institutional syllabus & curriculum')}
            className="text-xs font-bold text-[var(--primary)] hover:underline flex items-center space-x-1"
          >
            <span>View All Subjects</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-black uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3">#</th>
                <th className="py-3 px-3">Subject</th>
                <th className="py-3 px-3">Teacher</th>
                <th className="py-3 px-3 text-center">Max Marks</th>
                <th className="py-3 px-3 text-center">Obtained Marks</th>
                <th className="py-3 px-3 text-center">Percentage</th>
                <th className="py-3 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {selectedStudent.assignedSubjects.map((sub, idx) => (
                <tr key={sub.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="py-3 px-3 font-mono text-[var(--text-muted)]">{idx + 1}</td>
                  <td className="py-3 px-3 font-bold text-[var(--text-main)]">{sub.name}</td>
                  <td className="py-3 px-3 text-[var(--text-muted)]">{sub.teacher}</td>
                  <td className="py-3 px-3 text-center text-[var(--text-muted)]">{sub.maxMarks}</td>
                  <td className="py-3 px-3 text-center font-black text-[var(--primary)]">{sub.obtainedMarks}</td>
                  <td className="py-3 px-3 text-center font-bold text-[var(--text-main)]">{sub.percentage}%</td>
                  <td className="py-3 px-3 text-right">
                    <span
                      className={`inline-block px-3 py-0.5 rounded-full text-[10px] font-black ${
                        sub.status === 'Excellent'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                      }`}
                    >
                      {sub.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. FEE TRANSACTIONS & ATTENDANCE SUMMARY ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Fee Transactions Table (lg:col-span-8) */}
        <div className="lg:col-span-8 glass-panel rounded-3xl p-5 sm:p-7">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-subtle)]">
            <div className="flex items-center space-x-2.5">
              <Receipt className="w-5 h-5 text-[var(--primary)]" />
              <h3 className="font-black text-base sm:text-lg text-[var(--text-main)]">
                Fee Transactions
              </h3>
            </div>
            <button
              onClick={() => alert('Full transaction history opened')}
              className="text-xs font-bold text-[var(--primary)] hover:underline flex items-center space-x-1"
            >
              <span>View All Transactions</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-black uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-2.5">#</th>
                  <th className="py-3 px-2.5">Receipt No</th>
                  <th className="py-3 px-2.5">Fee Type</th>
                  <th className="py-3 px-2.5">Month</th>
                  <th className="py-3 px-2.5 text-right">Amount</th>
                  <th className="py-3 px-2.5 text-right">Paid</th>
                  <th className="py-3 px-2.5 text-right">Balance</th>
                  <th className="py-3 px-2.5 text-center">Date</th>
                  <th className="py-3 px-2.5 text-right">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {selectedStudent.feeTransactions.map((tx, idx) => (
                  <tr key={tx.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                    <td className="py-3 px-2.5 font-mono text-[var(--text-muted)]">{idx + 1}</td>
                    <td className="py-3 px-2.5 font-bold font-mono text-[var(--text-main)]">{tx.receiptNo}</td>
                    <td className="py-3 px-2.5 text-[var(--text-main)] font-semibold">{tx.feeType}</td>
                    <td className="py-3 px-2.5 text-[var(--text-muted)]">{tx.month}</td>
                    <td className="py-3 px-2.5 text-right text-[var(--text-main)] font-bold">৳{tx.amount.toLocaleString()}</td>
                    <td className="py-3 px-2.5 text-right text-emerald-400 font-black">৳{tx.paid.toLocaleString()}</td>
                    <td className="py-3 px-2.5 text-right text-rose-400 font-black">৳{tx.balance.toLocaleString()}</td>
                    <td className="py-3 px-2.5 text-center text-[var(--text-muted)] font-mono">{tx.date}</td>
                    <td className="py-3 px-2.5 text-right">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-black ${
                          tx.mode === 'Cash'
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            : tx.mode === 'Bank'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                        }`}
                      >
                        {tx.mode}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Attendance Summary Bar Chart (lg:col-span-4) */}
        <div className="lg:col-span-4 glass-panel rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
            <div className="flex items-center space-x-2.5">
              <Calendar className="w-5 h-5 text-[var(--primary)]" />
              <h3 className="font-black text-base sm:text-lg text-[var(--text-main)]">
                Attendance Summary
              </h3>
            </div>
            <div className="text-[10px] font-bold px-3 py-1.5 rounded-2xl glass-pill text-[var(--text-muted)] flex items-center gap-1.5">
              <span>Last 6 Months</span>
              <ChevronDown className="w-3 h-3" />
            </div>
          </div>

          {/* Bar Chart Container */}
          <div className="my-6">
            <div className="h-48 flex items-end justify-between gap-2.5 pt-6">
              {selectedStudent.attendanceMonthly.map((m) => {
                const heightPercent = m.percentage;
                return (
                  <div key={m.month} className="flex-1 flex flex-col items-center group cursor-pointer">
                    <span className="text-[10px] font-black text-emerald-400 mb-1 opacity-90 group-hover:scale-125 transition-transform">
                      {m.percentage}%
                    </span>
                    <div className="w-full bg-black/10 dark:bg-white/5 rounded-2xl h-36 flex items-end overflow-hidden p-1 shadow-inner">
                      <div
                        className="w-full rounded-xl bg-gradient-to-t from-teal-500 via-emerald-400 to-cyan-300 transition-all duration-700 group-hover:brightness-125 group-hover:shadow-[0_0_15px_rgba(16,185,129,0.5)]"
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-[var(--text-muted)] mt-2 group-hover:text-[var(--text-main)] transition-colors">
                      {m.month}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Average Callout */}
          <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-between text-xs shadow-inner">
            <span className="font-semibold text-emerald-400">Average Attendance Rate:</span>
            <span className="font-black text-emerald-400">95.0% (Exemplary)</span>
          </div>
        </div>
      </div>

      {/* MODAL DIALOGS */}
      <StudentIdCardModal
        student={selectedStudent}
        isOpen={showIdCard}
        onClose={() => setShowIdCard(false)}
      />
      <ReportCardModal
        student={selectedStudent}
        isOpen={showReportCard}
        onClose={() => setShowReportCard(false)}
      />
      <FeeSlipModal
        student={selectedStudent}
        isOpen={showFeeSlip}
        onClose={() => setShowFeeSlip(false)}
      />
      <CharacterCertificateModal
        student={selectedStudent}
        isOpen={showCertificate}
        onClose={() => setShowCertificate(false)}
      />
      <QuickFeeCollectModal
        student={selectedStudent}
        isOpen={showQuickFee}
        onClose={() => setShowQuickFee(false)}
      />
      <StudentAdmissionModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        studentToEdit={selectedStudent}
      />
    </div>
  );
};
