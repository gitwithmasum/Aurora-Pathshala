'use client';

import React from 'react';
import { X, Printer, Award } from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';

interface Props {
  student: Student;
  isOpen: boolean;
  onClose: () => void;
}

export const CharacterCertificateModal: React.FC<Props> = ({ student, isOpen, onClose }) => {
  const { schoolSettings } = useAcademic();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-2xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-[var(--border-subtle)] relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Printable Certificate */}
        <div id="printable-certificate" className="bg-amber-50/40 text-slate-900 p-8 rounded-2xl border-4 border-double border-amber-600/60 shadow-md text-center relative">
          <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/20 text-amber-700 flex items-center justify-center text-2xl mb-2">
            🏆
          </div>
          <h2 className="text-2xl font-black text-teal-950 uppercase tracking-wider">{schoolSettings.schoolName}</h2>
          <p className="text-xs text-slate-600">{schoolSettings.address}</p>

          <h3 className="text-lg font-serif italic text-amber-800 my-4 underline decoration-amber-400 underline-offset-4">
            Testimonial & Character Certificate
          </h3>

          <p className="text-sm leading-relaxed text-slate-800 text-justify px-4 my-6">
            This is to certify that <strong className="text-teal-900 underline">{student.name}</strong>, son of{' '}
            <strong className="text-slate-900">{student.fatherName}</strong> and{' '}
            <strong className="text-slate-900">{student.motherName}</strong>, bearing Admission ID{' '}
            <strong className="text-teal-800 font-mono">{student.admissionNo}</strong>, has been a bonafide student of this institution in{' '}
            <strong>Class {student.class} (Section {student.section}, Roll: {student.roll})</strong> for the Academic Session{' '}
            <strong>{student.academicSession}</strong>.
            <br /><br />
            To the best of our knowledge and school records, he bears a commendable moral character, exemplary disciplinary conduct, and good academic aptitude. He has never taken part in any activity detrimental to the discipline of the institution.
            <br /><br />
            We wish him every success and brilliance in all his future academic pursuits.
          </p>

          <div className="flex justify-between items-end mt-12 pt-6 border-t border-slate-300 text-xs text-slate-600 px-6">
            <div className="text-left">
              <p>Issue Date: {new Date().toLocaleDateString('en-GB')}</p>
              <p>Ref No: DVPS/CERT/{student.admissionNo}/2027</p>
            </div>
            <div className="text-center">
              <div className="w-32 border-b-2 border-slate-700 mb-1 font-serif italic font-bold text-teal-900 text-sm">
                Dr. A. Rahman
              </div>
              <span className="font-semibold text-slate-800">Principal</span>
              <p className="text-[10px] text-slate-500">{schoolSettings.schoolName}</p>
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
            <span>Print Certificate</span>
          </button>
        </div>
      </div>
    </div>
  );
};
