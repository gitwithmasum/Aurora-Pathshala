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
    <div className="space-y-6 animate-fade-in">
      {/* 1. TOP METRIC STATS CARDS */}
      <StatCards />

      {/* 2. STUDENT HERO PROFILE & FEE OVERVIEW GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Student Details Card (lg:col-span-7) */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 transition-all duration-300">
          {/* Quick Action Button Bar */}
          <div className="flex flex-wrap items-center justify-end gap-2 pb-4 border-b border-[var(--border-subtle)]">
            <button
              onClick={() => setShowIdCard(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-colors shadow-sm"
            >
              <IdCard className="w-3.5 h-3.5" />
              <span>ID Card</span>
            </button>
            <button
              onClick={() => setShowReportCard(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors shadow-sm"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Report Card</span>
            </button>
            <button
              onClick={() => setShowFeeSlip(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 transition-colors shadow-sm"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Fee Slip</span>
            </button>
            <button
              onClick={() => setShowCertificate(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition-colors shadow-sm"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Character Certificate</span>
            </button>
            <button
              onClick={() => setShowEditModal(true)}
              className="p-1.5 rounded-xl text-blue-600 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition-colors"
              title="Edit Student Info"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleArchive}
              className="p-1.5 rounded-xl text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 transition-colors"
              title="Archive Student"
            >
              <Archive className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Student Profile Info Row */}
          <div className="flex flex-col sm:flex-row items-start space-y-4 sm:space-y-0 sm:space-x-6 pt-5">
            {/* Student Photo Column */}
            <div className="flex flex-col items-center flex-shrink-0 mx-auto sm:mx-0">
              <div className="w-28 h-32 rounded-2xl overflow-hidden ring-4 ring-emerald-500/20 shadow-lg relative bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedStudent.photoUrl}
                  alt={selectedStudent.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="mt-2.5 inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
                {selectedStudent.status}
              </span>
            </div>

            {/* Student Details Fields */}
            <div className="flex-1 space-y-3 w-full">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-[var(--text-main)] tracking-tight">
                  {selectedStudent.name}
                </h2>
                {/* Identification Tags */}
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px] font-bold">
                  <span className="px-2.5 py-0.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                    ID: {selectedStudent.admissionNo}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    Class: {selectedStudent.class}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                    Section: {selectedStudent.section}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                    Roll: {selectedStudent.roll}
                  </span>
                </div>
              </div>

              {/* Key Details List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 text-xs pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0">Father's Name</span>
                  <span className="text-[var(--text-main)] font-semibold">: {selectedStudent.fatherName}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0">Mother's Name</span>
                  <span className="text-[var(--text-main)] font-semibold">: {selectedStudent.motherName}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0">Guardian</span>
                  <span className="text-[var(--text-main)] font-semibold">: {selectedStudent.guardianName}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0">Contact</span>
                  <span className="text-[var(--text-main)] font-semibold">: {selectedStudent.contact}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0">Date of Birth</span>
                  <span className="text-[var(--text-main)] font-semibold">: {selectedStudent.dateOfBirth}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0">Gender</span>
                  <span className="text-[var(--text-main)] font-semibold">: {selectedStudent.gender}</span>
                </div>
                <div className="sm:col-span-2 flex items-start space-x-2">
                  <span className="text-[var(--text-muted)] w-24 flex-shrink-0">Address</span>
                  <span className="text-[var(--text-main)] font-semibold">: {selectedStudent.address}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Fee Overview Banner (lg:col-span-5) */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between">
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
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--text-main)]">Fee Overview</h3>
                  <p className="text-[10px] text-[var(--text-muted)]">Session: {selectedStudent.academicSession}</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                Active Cycle
              </span>
            </div>

            {/* 3 Fee Figures in BDT (৳) */}
            <div className="grid grid-cols-3 gap-3 my-5 text-center">
              <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)]">
                <span className="text-[10px] font-semibold text-[var(--text-muted)] block">Total Fee</span>
                <span className="text-base sm:text-lg font-black text-[var(--text-main)]">
                  ৳{selectedStudent.fees.totalFee.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 block">Paid Amount</span>
                <span className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400">
                  ৳{selectedStudent.fees.paidAmount.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                <span className="text-[10px] font-semibold text-rose-500 block">Balance</span>
                <span className="text-base sm:text-lg font-black text-rose-500">
                  ৳{selectedStudent.fees.balance.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Fee Breakdown Pills */}
            <div className="text-xs space-y-1.5">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Fee Breakdown:</span>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] font-medium text-[var(--text-main)]">
                  Admission Fee: <strong className="text-[var(--primary)]">৳{selectedStudent.fees.admissionFee}</strong>
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] font-medium text-[var(--text-main)]">
                  Tuition Fee: <strong className="text-[var(--primary)]">৳{selectedStudent.fees.tuitionFee}</strong>
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] font-medium text-[var(--text-main)]">
                  Others: <strong className="text-[var(--primary)]">৳{selectedStudent.fees.others}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Fee Collect Button */}
          <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
            <button
              onClick={() => setShowQuickFee(true)}
              className="w-full py-2.5 px-4 rounded-2xl font-bold text-xs sm:text-sm bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2 group"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>Quick Fee Collect</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. ASSIGNED SUBJECTS (6) TABLE */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center space-x-2">
            <BookOpen className="w-4 h-4 text-[var(--primary)]" />
            <h3 className="font-extrabold text-sm sm:text-base text-[var(--text-main)]">
              Assigned Subjects ({selectedStudent.assignedSubjects.length})
            </h3>
          </div>
          <button
            onClick={() => alert('Viewing all institutional syllabus & curriculum')}
            className="text-xs font-bold text-[var(--primary)] hover:underline flex items-center space-x-1"
          >
            <span>View All Subjects</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Subject</th>
                <th className="py-2.5 px-3">Teacher</th>
                <th className="py-2.5 px-3 text-center">Max Marks</th>
                <th className="py-2.5 px-3 text-center">Obtained Marks</th>
                <th className="py-2.5 px-3 text-center">Percentage</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {selectedStudent.assignedSubjects.map((sub, idx) => (
                <tr key={sub.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="py-2.5 px-3 font-mono text-[var(--text-muted)]">{idx + 1}</td>
                  <td className="py-2.5 px-3 font-bold text-[var(--text-main)]">{sub.name}</td>
                  <td className="py-2.5 px-3 text-[var(--text-muted)]">{sub.teacher}</td>
                  <td className="py-2.5 px-3 text-center text-[var(--text-muted)]">{sub.maxMarks}</td>
                  <td className="py-2.5 px-3 text-center font-bold text-[var(--primary)]">{sub.obtainedMarks}</td>
                  <td className="py-2.5 px-3 text-center font-semibold text-[var(--text-main)]">{sub.percentage}%</td>
                  <td className="py-2.5 px-3 text-right">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        sub.status === 'Excellent'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30'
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
        <div className="lg:col-span-8 glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center space-x-2">
              <Receipt className="w-4 h-4 text-[var(--primary)]" />
              <h3 className="font-extrabold text-sm sm:text-base text-[var(--text-main)]">
                Fee Transactions
              </h3>
            </div>
            <button
              onClick={() => alert('Full transaction history opened')}
              className="text-xs font-bold text-[var(--primary)] hover:underline flex items-center space-x-1"
            >
              <span>View All Transactions</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-2">#</th>
                  <th className="py-2.5 px-2">Receipt No</th>
                  <th className="py-2.5 px-2">Fee Type</th>
                  <th className="py-2.5 px-2">Month</th>
                  <th className="py-2.5 px-2 text-right">Amount</th>
                  <th className="py-2.5 px-2 text-right">Paid</th>
                  <th className="py-2.5 px-2 text-right">Balance</th>
                  <th className="py-2.5 px-2 text-center">Date</th>
                  <th className="py-2.5 px-2 text-right">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {selectedStudent.feeTransactions.map((tx, idx) => (
                  <tr key={tx.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                    <td className="py-2.5 px-2 font-mono text-[var(--text-muted)]">{idx + 1}</td>
                    <td className="py-2.5 px-2 font-bold font-mono text-[var(--text-main)]">{tx.receiptNo}</td>
                    <td className="py-2.5 px-2 text-[var(--text-main)] font-medium">{tx.feeType}</td>
                    <td className="py-2.5 px-2 text-[var(--text-muted)]">{tx.month}</td>
                    <td className="py-2.5 px-2 text-right text-[var(--text-main)] font-semibold">৳{tx.amount.toLocaleString()}</td>
                    <td className="py-2.5 px-2 text-right text-emerald-600 dark:text-emerald-400 font-bold">৳{tx.paid.toLocaleString()}</td>
                    <td className="py-2.5 px-2 text-right text-rose-500 font-bold">৳{tx.balance.toLocaleString()}</td>
                    <td className="py-2.5 px-2 text-center text-[var(--text-muted)]">{tx.date}</td>
                    <td className="py-2.5 px-2 text-right">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                          tx.mode === 'Cash'
                            ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                            : tx.mode === 'Bank'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-purple-500/15 text-purple-600 dark:text-purple-400'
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
        <div className="lg:col-span-4 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-[var(--primary)]" />
              <h3 className="font-extrabold text-sm sm:text-base text-[var(--text-main)]">
                Attendance Summary
              </h3>
            </div>
            <div className="text-[10px] font-bold px-2 py-1 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] text-[var(--text-muted)] flex items-center gap-1">
              <span>Last 6 Months</span>
              <ChevronDown className="w-3 h-3" />
            </div>
          </div>

          {/* Bar Chart Container */}
          <div className="my-6">
            <div className="h-44 flex items-end justify-between gap-2 pt-6">
              {selectedStudent.attendanceMonthly.map((m) => {
                const heightPercent = m.percentage;
                return (
                  <div key={m.month} className="flex-1 flex flex-col items-center group">
                    <span className="text-[10px] font-bold text-emerald-500 mb-1 opacity-90 group-hover:scale-110 transition-transform">
                      {m.percentage}%
                    </span>
                    <div className="w-full bg-black/5 dark:bg-white/5 rounded-2xl h-32 flex items-end overflow-hidden p-0.5">
                      <div
                        className="w-full rounded-xl bg-gradient-to-t from-teal-500 to-emerald-400 transition-all duration-700 group-hover:brightness-110 shadow-md"
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-[var(--text-muted)] mt-2">
                      {m.month}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Average Callout */}
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between text-xs">
            <span className="font-medium text-emerald-700 dark:text-emerald-300">Average Attendance Rate:</span>
            <span className="font-black text-emerald-600 dark:text-emerald-400">95.0% (Exemplary)</span>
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
