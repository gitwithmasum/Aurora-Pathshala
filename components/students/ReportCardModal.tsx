'use client';

import React from 'react';
import { X, Printer, Award, FileSpreadsheet } from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';

interface Props {
  student: Student;
  isOpen: boolean;
  onClose: () => void;
}

export const ReportCardModal: React.FC<Props> = ({ student, isOpen, onClose }) => {
  const { schoolSettings } = useAcademic();

  if (!isOpen) return null;

  const totalMax = student.assignedSubjects.reduce((acc, s) => acc + s.maxMarks, 0);
  const totalObt = student.assignedSubjects.reduce((acc, s) => acc + (s.obtainedMarks || 0), 0);
  const overallPercentage = Math.round((totalObt / totalMax) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-2xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-[var(--border-subtle)] relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Printable Report Card Document */}
        <div id="printable-report-card" className="bg-white text-slate-800 p-6 rounded-2xl border border-slate-200 shadow-sm">
          {/* Header */}
          <div className="text-center border-b-2 border-teal-800 pb-4 mb-4">
            <h2 className="text-xl sm:text-2xl font-black text-teal-900 uppercase tracking-tight">
              {schoolSettings.schoolName}
            </h2>
            <p className="text-xs text-slate-500 font-medium">{schoolSettings.address} | Phone: {schoolSettings.phone}</p>
            <div className="inline-block mt-2 px-3 py-1 bg-teal-50 border border-teal-700/30 text-teal-800 rounded-full font-bold text-xs uppercase tracking-wider">
              ACADEMIC PROGRESS REPORT CARD • SESSION {student.academicSession}
            </div>
          </div>

          {/* Student Info Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mb-6 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div><span className="text-slate-500">Student Name:</span> <strong className="block text-slate-800">{student.name}</strong></div>
            <div><span className="text-slate-500">Admission No:</span> <strong className="block text-teal-700">{student.admissionNo}</strong></div>
            <div><span className="text-slate-500">Class & Sec:</span> <strong className="block text-slate-800">Class {student.class} ({student.section})</strong></div>
            <div><span className="text-slate-500">Roll No:</span> <strong className="block text-slate-800">{student.roll}</strong></div>
            <div><span className="text-slate-500">Father's Name:</span> <strong className="block text-slate-800">{student.fatherName}</strong></div>
            <div><span className="text-slate-500">Mother's Name:</span> <strong className="block text-slate-800">{student.motherName}</strong></div>
            <div><span className="text-slate-500">Attendance:</span> <strong className="block text-emerald-600">95.2% (Regular)</strong></div>
            <div><span className="text-slate-500">Result Status:</span> <strong className="block text-emerald-700 font-bold">PASSED (A+)</strong></div>
          </div>

          {/* Subjects Table */}
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-left text-xs border border-slate-200 rounded-lg">
              <thead className="bg-teal-900 text-white font-semibold">
                <tr>
                  <th className="p-2 border">Subject</th>
                  <th className="p-2 border">Teacher</th>
                  <th className="p-2 border text-center">Max Marks</th>
                  <th className="p-2 border text-center">Obtained</th>
                  <th className="p-2 border text-center">Percentage</th>
                  <th className="p-2 border text-center">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {student.assignedSubjects.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50">
                    <td className="p-2 border font-medium text-slate-800">{sub.name}</td>
                    <td className="p-2 border text-slate-600">{sub.teacher}</td>
                    <td className="p-2 border text-center">{sub.maxMarks}</td>
                    <td className="p-2 border text-center font-bold text-teal-800">{sub.obtainedMarks}</td>
                    <td className="p-2 border text-center">{sub.percentage}%</td>
                    <td className="p-2 border text-center font-bold text-emerald-700">{sub.grade}</td>
                  </tr>
                ))}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={2} className="p-2 border text-right">Grand Total:</td>
                  <td className="p-2 border text-center">{totalMax}</td>
                  <td className="p-2 border text-center text-teal-900">{totalObt}</td>
                  <td className="p-2 border text-center text-emerald-700">{overallPercentage}%</td>
                  <td className="p-2 border text-center text-emerald-700">GPA 5.00 (A+)</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Remarks & Signatures */}
          <div className="p-3 bg-teal-50/50 rounded-xl border border-teal-100 text-xs mb-8">
            <span className="font-bold text-teal-900">Class Teacher Remarks: </span>
            <span className="text-slate-700 italic">"Exceptional analytical capability and active classroom participation. Promoted with distinction."</span>
          </div>

          <div className="flex justify-between items-end pt-6 border-t border-slate-300 text-xs text-slate-600">
            <div className="text-center">
              <div className="w-28 border-b border-slate-400 mb-1"></div>
              <span>Class Teacher</span>
            </div>
            <div className="text-center">
              <div className="w-28 border-b border-slate-400 mb-1 font-serif italic text-teal-900 font-bold">A. Rahman</div>
              <span>Principal Signature</span>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="mt-6 flex items-center justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/10"
          >
            Close
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] transition-all shadow-md"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report Card</span>
          </button>
        </div>
      </div>
    </div>
  );
};
