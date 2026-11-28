'use client';

import React from 'react';
import { X, Printer, Download, Award, CheckCircle } from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';

interface Props {
  student: Student;
  isOpen: boolean;
  onClose: () => void;
}

export const StudentIdCardModal: React.FC<Props> = ({ student, isOpen, onClose }) => {
  const { schoolSettings } = useAcademic();

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel w-full max-w-md rounded-3xl p-6 shadow-2xl border border-[var(--border-subtle)] relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2 mb-4">
          <Award className="w-5 h-5 text-[var(--primary)]" />
          <h2 className="text-base font-bold text-[var(--text-main)]">Printable Student ID Card</h2>
        </div>

        {/* The Printable ID Card Container */}
        <div
          id="student-id-card"
          className="rounded-2xl p-4 text-white relative overflow-hidden shadow-xl border border-white/20 select-none"
          style={{
            background: 'linear-gradient(135deg, #063D3A 0%, #0C7075 50%, #05161A 100%)',
          }}
        >
          {/* Card Header */}
          <div className="text-center pb-3 border-b border-white/20">
            <div className="w-48 mx-auto mb-1 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logos/aurora_pathshala_brand.png"
                alt="Aurora Pathshala"
                className="w-full h-auto max-h-14 object-contain filter drop-shadow-[0_2px_8px_rgba(245,158,11,0.4)]"
              />
            </div>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[8px] font-bold bg-emerald-500/30 text-emerald-300 border border-emerald-400/40">
              STUDENT IDENTITY CARD • {student.academicSession}
            </span>
          </div>

          {/* Card Body */}
          <div className="flex items-center space-x-4 py-3">
            <div className="w-20 h-24 rounded-xl overflow-hidden ring-2 ring-amber-300 flex-shrink-0 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={student.photoUrl}
                alt={student.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1 text-xs">
              <h4 className="font-bold text-sm text-white">{student.name}</h4>
              <p className="text-[11px] text-amber-300 font-semibold">
                ID: <span className="text-white">{student.admissionNo}</span>
              </p>
              <p className="text-[10px] text-slate-200">
                Class: <span className="font-semibold">{student.class}</span> | Section: <span className="font-semibold">{student.section}</span> | Roll: <span className="font-semibold">{student.roll}</span>
              </p>
              <p className="text-[10px] text-slate-200">
                Blood: <span className="font-semibold text-rose-300">{student.bloodGroup || 'B+'}</span>
              </p>
              <p className="text-[10px] text-slate-200 truncate">
                Guardian: <span className="font-semibold">{student.guardianName}</span>
              </p>
              <p className="text-[10px] text-slate-200">
                Phone: <span className="font-semibold">{student.contact}</span>
              </p>
            </div>
          </div>

          {/* Card Footer Barcode & Signature */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[9px] text-slate-300">
            <div>
              <div className="font-mono text-[8px] tracking-widest text-slate-400">|||| | ||||| || ||||</div>
              <span>{student.admissionNo}-DVPS</span>
            </div>
            <div className="text-right">
              <div className="font-serif italic text-amber-200 text-xs">Dr. A. Rahman</div>
              <span className="text-[8px] text-slate-400 border-t border-slate-500 pt-0.5">Principal Signature</span>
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
            onClick={handlePrint}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] transition-all shadow-md"
          >
            <Printer className="w-4 h-4" />
            <span>Print ID Card</span>
          </button>
        </div>
      </div>
    </div>
  );
};
